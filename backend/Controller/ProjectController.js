import {
  createDocument,
  deleteDocument,
  getDocument,
  getOwnedDocument,
  listDocuments,
  updateDocument,
} from "../Services/Firestore.js";

const COLLECTION = "projects";

const cleanString = (value, max) =>
  typeof value === "string" && value.trim()
    ? value.trim().slice(0, max)
    : "";

const validUrl = (value) => {
  if (!value) return "";
  try {
    const parsed = new URL(value);
    return ["http:", "https:"].includes(parsed.protocol) ? value : "";
  } catch {
    return "";
  }
};

const stringList = (value, max = 10) =>
  Array.isArray(value)
    ? value
        .filter((item) => typeof item === "string" && item.trim())
        .map((item) => item.trim().slice(0, 40))
        .slice(0, max)
    : [];

const withRating = async (project) => {
  const feedback = await listDocuments(
    `${COLLECTION}/${project._id}/feedback`,
    { max: 100 }
  );
  const count = feedback.length;
  const average = count
    ? Math.round(
        (feedback.reduce((sum, item) => sum + (Number(item.rating) || 0), 0) /
          count) *
          10
      ) / 10
    : 0;
  return { ...project, averageRating: average, feedbackCount: count, feedback };
};

export const listProjects = async (req, res) => {
  try {
    const projects = await listDocuments(COLLECTION, {
      orderBy: [["createdAt", "desc"]],
      max: 200,
    });

    const stack = cleanString(req.query.stack, 40).toLowerCase();
    const groupId = cleanString(req.query.groupId, 80);
    const search = cleanString(req.query.search, 80).toLowerCase();

    const filtered = projects.filter((project) => {
      if (stack && !(project.techStack || []).some((t) => t.toLowerCase() === stack)) {
        return false;
      }
      if (groupId && project.groupId !== groupId) return false;
      if (search) {
        const haystack = `${project.title || ""} ${project.description || ""}`.toLowerCase();
        if (!haystack.includes(search)) return false;
      }
      return true;
    });

    const decorated = await Promise.all(filtered.map(withRating));
    if (req.query.sort === "rating") {
      decorated.sort(
        (a, b) => b.averageRating - a.averageRating || b.feedbackCount - a.feedbackCount
      );
    }

    return res.status(200).json(decorated);
  } catch (error) {
    console.error("Error listing projects:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getProjectById = async (req, res) => {
  try {
    const project = await getDocument(`${COLLECTION}/${req.params.id}`);
    if (!project) return res.status(404).json({ message: "Project not found" });
    return res.status(200).json(await withRating(project));
  } catch (error) {
    console.error("Error fetching project:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const createProject = async (req, res) => {
  try {
    const body = req.body || {};
    const title = cleanString(body.title, 120);
    const description = cleanString(body.description, 2000);
    if (!title || !description) {
      return res.status(400).json({ message: "title and description are required" });
    }

    const project = await createDocument(COLLECTION, {
      ownerUid: req.user.uid,
      author: req.user.name || req.user.email || "Peerly member",
      title,
      description,
      repoUrl: validUrl(body.repoUrl),
      demoUrl: validUrl(body.demoUrl),
      techStack: stringList(body.techStack),
      groupId: cleanString(body.groupId, 80),
      imageUrl: validUrl(body.imageUrl),
      feedbackTopics: stringList(body.feedbackTopics, 5),
      averageRating: 0,
      feedbackCount: 0,
    });
    return res.status(201).json(project);
  } catch (error) {
    console.error("Error creating project:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const addFeedback = async (req, res) => {
  try {
    const { id } = req.params;
    const rating = Number(req.body?.rating);
    const text = cleanString(req.body?.text, 1000);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !text) {
      return res
        .status(400)
        .json({ message: "rating must be 1-5 and feedback cannot be empty" });
    }

    const project = await getDocument(`${COLLECTION}/${id}`);
    if (!project) return res.status(404).json({ message: "Project not found" });
    if (project.ownerUid === req.user.uid) {
      return res.status(403).json({ message: "You cannot review your own project" });
    }

    const feedback = await createDocument(`${COLLECTION}/${id}/feedback`, {
      authorUid: req.user.uid,
      author: req.user.name || req.user.email || "Peerly member",
      rating,
      text,
    });

    const all = await listDocuments(`${COLLECTION}/${id}/feedback`, { max: 500 });
    const average = Math.round(
      (all.reduce((sum, item) => sum + (Number(item.rating) || 0), 0) / all.length) * 10
    ) / 10;
    await updateDocument(COLLECTION, id, {
      averageRating: average,
      feedbackCount: all.length,
    });

    return res.status(201).json(feedback);
  } catch (error) {
    console.error("Error saving feedback:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteProject = async (req, res) => {
  try {
    const project = await getOwnedDocument(COLLECTION, req.params.id, req.user.uid);
    if (!project) {
      return res.status(404).json({ message: "Project not found or unauthorized" });
    }
    await deleteDocument(COLLECTION, req.params.id);
    return res.status(200).json({ message: "Project deleted successfully" });
  } catch (error) {
    console.error("Error deleting project:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
