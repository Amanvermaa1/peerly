import axios from "axios";
import {
  createDocument,
  getDocument,
  listDocuments,
  setDocument,
} from "../Services/Firestore.js";

const SHEETS = "sheets";
const QUESTIONS = "questions";

const sanitize = (user) => {
  const plain = { ...user };
  delete plain.password;
  delete plain.__v;
  return plain;
};

const entrySheetId = (entry) =>
  String(entry?.sheet_id?._id || entry?.sheet_id || "");

const solvedIds = (entry) =>
  (entry?.solved_questions || [])
    .map((item) => String(item?.question_id?._id || item?.question_id || item))
    .filter(Boolean);

const handleCreateSheet = async (req, res) => {
  try {
    const { title, description } = req.body;
    const uid = req.user.uid;
    if (!title) {
      return res.status(400).json({ error: "Title is required." });
    }

    const user = await getDocument(`users/${uid}`);
    if (!user) return res.status(404).json({ error: "Author not found." });

    const sheet = await createDocument(SHEETS, {
      title,
      description: description || "",
      author: uid,
      authorUid: uid,
      questions: [],
      visibility: "Public",
    });

    return res.status(201).json({
      message: "Sheet created successfully.",
      sheet,
    });
  } catch (error) {
    console.error("Create Sheet Error:", error);
    return res.status(500).json({ error: "Server error. Try again later." });
  }
};

const handleFetchAndAddQuestions = async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: "Please login." });

    const { sheetId } = req.body;
    if (!sheetId) return res.status(400).json({ error: "Sheet ID required." });

    const sheet = await getDocument(`${SHEETS}/${sheetId}`);
    if (!sheet) return res.status(404).json({ error: "Sheet not found." });

    const isOwner = sheet.author === uid || sheet.authorUid === uid;
    if (!isOwner) {
      const user = await getDocument(`users/${uid}`);
      const isFollower = (user?.sheets || []).some(
        (entry) => entrySheetId(entry) === sheetId
      );
      if (!isFollower) {
        return res
          .status(403)
          .json({ error: "Not authorized to import questions into this sheet." });
      }
    }

    const { data } = await axios.get(
      "https://node.codolio.com/api/question-tracker/v1/sheet/public/get-sheet-by-slug/striver-sde-sheet",
      { timeout: 15000 }
    );
    const questionsData = data?.data?.questions;
    if (!Array.isArray(questionsData)) {
      return res.status(400).json({ error: "Invalid API response." });
    }

    const knownIds = new Set(
      (sheet.questions || []).map((id) => String(id?._id || id))
    );
    const questionIds = [];

    for (const item of questionsData) {
      const q = item.questionId;
      let existing = (
        await listDocuments(QUESTIONS, { where: [["title", "==", q.name]], max: 1 })
      )[0];

      if (!existing) {
        existing = await createDocument(QUESTIONS, {
          title: q.name,
          platform: q.platform,
          url: q.problemUrl,
          difficulty: q.difficulty,
          topic: item.topic,
          topicTags: q.topics,
        });
      }

      if (!knownIds.has(existing._id)) {
        knownIds.add(existing._id);
        questionIds.push(existing._id);
      }
    }

    if (questionIds.length === 0) {
      return res.status(200).json({ message: "No new questions to add." });
    }

    const updated = await setDocument(SHEETS, sheetId, {
      questions: [...knownIds],
    });

    return res.status(200).json({ message: "Questions added.", sheet: updated });
  } catch (error) {
    console.error("Fetch/Add Questions Error:", error);
    return res.status(500).json({ error: "Server error." });
  }
};

const handleFollowSheet = async (req, res) => {
  try {
    const { sheetId } = req.body;
    const uid = req.user.uid;
    if (!sheetId || !uid) {
      return res.status(400).json({ error: "User ID and Sheet ID required." });
    }

    const [user, sheet] = await Promise.all([
      getDocument(`users/${uid}`),
      getDocument(`${SHEETS}/${sheetId}`),
    ]);
    if (!user || !sheet) {
      return res.status(404).json({ error: "User or Sheet not found." });
    }

    const sheets = Array.isArray(user.sheets) ? [...user.sheets] : [];
    const index = sheets.findIndex((entry) => entrySheetId(entry) === sheetId);

    if (index !== -1) {
      sheets.splice(index, 1);
      const updated = await setDocument("users", uid, { sheets });
      return res.status(200).json({
        message: "Unfollowed the sheet.",
        user: sanitize(updated),
      });
    }

    sheets.push({ sheet_id: sheetId, solved_questions: [] });
    const updated = await setDocument("users", uid, { sheets });
    return res.status(200).json({
      message: "Followed the sheet.",
      user: sanitize(updated),
    });
  } catch (error) {
    console.error("Follow Sheet Error:", error);
    return res.status(500).json({ error: "Server error." });
  }
};

const handleGetAllSheets = async (req, res) => {
  try {
    const sheets = await listDocuments(SHEETS);
    const visible = sheets.filter(
      (sheet) =>
        sheet.visibility === "Public" ||
        sheet.author === req.user.uid ||
        sheet.authorUid === req.user.uid
    );
    return res.status(200).json({ success: true, data: visible });
  } catch (error) {
    console.error("Get All Sheets Error:", error);
    return res.status(500).json({ success: false, error: "Server error." });
  }
};

const handleGetSheetById = async (req, res) => {
  try {
    const { sheetId } = req.body;
    const uid = req.user.uid;

    const [sheet, user, notes] = await Promise.all([
      getDocument(`${SHEETS}/${sheetId}`),
      getDocument(`users/${uid}`),
      listDocuments("notes", { where: [["ownerUid", "==", uid]] }),
    ]);
    if (!sheet) return res.status(404).json({ error: "Sheet not found." });
    if (!user) return res.status(404).json({ error: "User not found." });

    const followed = (user.sheets || []).find(
      (entry) => entrySheetId(entry) === sheetId
    );
    const solved = new Set(solvedIds(followed));
    const noteByQuestion = new Map(
      notes
        .map((note) => [String(note.question_id || note.questionId), note._id])
        .filter(([id]) => id)
    );

    const ids = (sheet.questions || []).map((id) => String(id?._id || id));
    const questions = await Promise.all(
      ids.map((id) => getDocument(`${QUESTIONS}/${id}`))
    );

    const grouped = {};
    let totalSolved = 0;

    questions.filter(Boolean).forEach((q) => {
      const topic = q.topic || "General";
      grouped[topic] = grouped[topic] || [];
      const isSolved = solved.has(q._id);

      grouped[topic].push({
        questionId: q._id,
        title: q.title,
        platform: q.platform,
        url: q.url,
        difficulty: q.difficulty,
        topicTags: q.topicTags,
        status: isSolved ? "Completed" : "Not Attempted",
        noteId: noteByQuestion.get(q._id) || null,
      });

      if (isSolved) totalSolved++;
    });

    const formatted = Object.entries(grouped).map(([topic, items]) => ({
      topic,
      questions: items,
    }));

    return res.status(200).json({
      success: true,
      title: sheet.title,
      description: sheet.description,
      totalquestion: questions.filter(Boolean).length,
      totalsolved: totalSolved,
      isFollowing: Boolean(followed),
      data: formatted,
    });
  } catch (error) {
    console.error("Get Sheet by ID Error:", error);
    return res.status(500).json({ error: "Server error." });
  }
};

const handleGetFollowedSheets = async (req, res) => {
  try {
    const user = await getDocument(`users/${req.user.uid}`);
    if (!user) return res.status(404).json({ error: "User not found." });

    const entries = (user.sheets || []).filter((entry) => entrySheetId(entry));
    const sheets = await Promise.all(
      entries.map((entry) => getDocument(`${SHEETS}/${entrySheetId(entry)}`))
    );

    const followedSheets = entries
      .map((entry, index) => ({ entry, sheet: sheets[index] }))
      .filter(({ sheet }) => sheet)
      .map(({ entry, sheet }) => ({
        id: sheet._id,
        title: sheet.title,
        description: sheet.description,
        totalQuestions: (sheet.questions || []).length,
        solvedQuestions: solvedIds(entry).length,
      }));

    return res.status(200).json({ success: true, data: followedSheets });
  } catch (error) {
    console.error("Get Followed Sheets Error:", error);
    return res.status(500).json({ success: false, error: "Server error." });
  }
};

export {
  handleCreateSheet,
  handleFollowSheet,
  handleGetAllSheets,
  handleGetSheetById,
  handleGetFollowedSheets,
  handleFetchAndAddQuestions,
};
