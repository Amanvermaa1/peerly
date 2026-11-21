import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { Link, useParams } from "react-router-dom";
import { getDownloadURL, ref as storageRef, uploadBytes } from "firebase/storage";
import { imageDb } from "../firebase/firebase";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(
  /\/$/,
  ""
);

const EMPTY_FORM = {
  title: "",
  description: "",
  techStack: "",
  repoUrl: "",
  demoUrl: "",
  groupId: "",
};

const projectId = (project) => project._id || project.id;

function ProjectCard({ project, onChanged }) {
  const [rating, setRating] = useState("5");
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const user = useSelector((state) => state.auth.user);
  const uid = user?.uid || user?.id;
  const id = projectId(project);
  const feedback = Array.isArray(project.feedback) ? project.feedback : [];
  const isOwner = Boolean(uid) && project.ownerUid === uid;

  const average = project.feedbackCount
    ? Number(project.averageRating).toFixed(1)
    : "—";

  const submitFeedback = async (event) => {
    event.preventDefault();
    if (!uid || !comment.trim()) return;
    try {
      await axios.post(`${API_BASE}/api/projects/${id}/feedback`, {
        rating: Number(rating),
        text: comment.trim(),
      });
      setComment("");
      setError("");
      onChanged();
    } catch (submitError) {
      setError(submitError.response?.data?.message || "Could not save feedback.");
    }
  };

  return (
    <article className="rounded-2xl border border-stone-200 bg-beige-50 p-6 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">{project.title}</h2>
          <p className="text-xs text-stone-500">
            {project.author || "Peerly member"}
            {project.groupId ? ` · ${project.groupId}` : ""}
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-semibold text-emerald-800">
          ★ {average}
        </span>
      </div>

      <p className="mt-3 whitespace-pre-wrap text-sm text-stone-700">
        {project.description}
      </p>

      {project.imageUrl && (
        <img
          src={project.imageUrl}
          alt={project.title}
          className="mt-3 max-h-56 w-full rounded-lg object-cover"
        />
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {(project.techStack || []).map((tech) => (
          <span
            key={tech}
            className="rounded-full border border-amber-600/30 bg-amber-50 px-2 py-0.5 text-xs text-amber-800"
          >
            {tech}
          </span>
        ))}
        {project.repoUrl && (
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-emerald-700 hover:underline"
          >
            View repository ↗
          </a>
        )}
        {project.demoUrl && (
          <a
            href={project.demoUrl}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-emerald-700 hover:underline"
          >
            Live demo ↗
          </a>
        )}
      </div>

      <div className="mt-5 border-t border-stone-200 pt-4">
        <h3 className="text-sm font-semibold text-stone-800">
          Feedback ({project.feedbackCount || 0})
        </h3>
        <ul className="mt-2 space-y-2">
          {feedback.map((item) => (
            <li key={item._id || item.id} className="rounded-lg bg-stone-100/70 p-3 text-sm">
              <div className="flex justify-between gap-3">
                <span className="font-medium text-stone-900">{item.author}</span>
                <span className="text-amber-700">
                  {"★".repeat(Number(item.rating) || 0)}
                </span>
              </div>
              <p className="mt-1 text-stone-700">{item.text}</p>
            </li>
          ))}
          {feedback.length === 0 && (
            <li className="text-sm text-stone-500">No feedback yet.</li>
          )}
        </ul>

        {isOwner ? (
          <p className="mt-3 text-sm text-stone-600">You cannot review your own project.</p>
        ) : uid ? (
          <form onSubmit={submitFeedback} className="mt-3 flex flex-wrap gap-2">
            <select
              value={rating}
              onChange={(event) => setRating(event.target.value)}
              className="rounded-lg border border-stone-300 bg-white px-2 py-2 text-sm text-stone-800"
              aria-label="Rating"
            >
              {[5, 4, 3, 2, 1].map((value) => (
                <option key={value} value={value}>
                  {value} stars
                </option>
              ))}
            </select>
            <input
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Add feedback..."
              className="min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900"
            />
            <button
              type="submit"
              disabled={!comment.trim()}
              className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              Submit
            </button>
          </form>
        ) : (
          <p className="mt-3 text-sm text-stone-600">Log in to leave feedback.</p>
        )}
        {error && <p className="mt-2 text-sm text-rose-600">{error}</p>}
      </div>
    </article>
  );
}

const Projects = () => {
  const [projects, setProjects] = useState([]);
  const [detail, setDetail] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [error, setError] = useState("");
  const { id: detailId } = useParams();
  const user = useSelector((state) => state.auth.user);
  const uid = user?.uid || user?.id;

  const loadProjects = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API_BASE}/api/projects`);
      setProjects(Array.isArray(data) ? data : []);
      setError("");
    } catch (loadError) {
      console.error("Project load failed:", loadError);
      setError("Could not load projects.");
    }
  }, []);

  useEffect(() => {
    if (detailId) {
      axios
        .get(`${API_BASE}/api/projects/${detailId}`)
        .then(({ data }) => {
          setDetail(data);
          setError("");
        })
        .catch(() => setError("Could not load project."));
      return;
    }
    loadProjects();
  }, [detailId, loadProjects]);

  const handleChange = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!uid || !form.title.trim()) return;
    try {
      let imageUrl = "";
      if (imageFile) {
        const target = storageRef(
          imageDb,
          `projects/${uid}-${Date.now()}-${imageFile.name}`
        );
        await uploadBytes(target, imageFile);
        imageUrl = await getDownloadURL(target);
      }

      await axios.post(`${API_BASE}/api/projects`, {
        ...form,
        techStack: form.techStack
          .split(",")
          .map((tech) => tech.trim())
          .filter(Boolean),
        imageUrl,
      });
      setForm(EMPTY_FORM);
      setImageFile(null);
      setError("");
      loadProjects();
    } catch (submitError) {
      console.error("Project publish failed:", submitError);
      setError(submitError.response?.data?.message || "Could not publish project.");
    }
  };

  if (detailId) {
    const reloadDetail = () =>
      axios
        .get(`${API_BASE}/api/projects/${detailId}`)
        .then(({ data }) => setDetail(data));
    return (
      <main className="min-h-screen bg-stone-50 px-4 py-24">
        <div className="mx-auto max-w-5xl space-y-6">
          <Link
            to="/explore"
            className="text-sm font-medium text-emerald-700 hover:underline"
          >
            ← Back to Explore
          </Link>
          {detail && <ProjectCard project={detail} onChanged={reloadDetail} />}
          {error && <p className="text-sm text-rose-600">{error}</p>}
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-24">
      <div className="mx-auto max-w-5xl space-y-8">
        <header>
          <h1 className="text-3xl font-bold text-stone-900">Projects</h1>
          <p className="mt-2 text-stone-600">
            Share what you built and give feedback to other Peerly members.
          </p>
        </header>

        {uid && (
          <form
            onSubmit={handleSubmit}
            className="grid gap-3 rounded-2xl border border-stone-200 bg-beige-50 p-6 shadow-sm md:grid-cols-2"
          >
            <input
              name="title"
              value={form.title}
              onChange={handleChange}
              placeholder="Project title"
              required
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 md:col-span-2"
            />
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="What does it do?"
              rows={3}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 md:col-span-2"
            />
            <input
              name="techStack"
              value={form.techStack}
              onChange={handleChange}
              placeholder="React, Node.js, Firebase"
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
            />
            <input
              name="groupId"
              value={form.groupId}
              onChange={handleChange}
              placeholder="Group ID (optional)"
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
            />
            <input
              name="repoUrl"
              value={form.repoUrl}
              onChange={handleChange}
              placeholder="Repository URL (optional)"
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
            />
            <input
              name="demoUrl"
              value={form.demoUrl}
              onChange={handleChange}
              placeholder="Demo URL (optional)"
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(event) => setImageFile(event.target.files?.[0] || null)}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 md:col-span-2"
            />
            <button
              type="submit"
              className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white md:col-span-2"
            >
              Publish project
            </button>
          </form>
        )}

        {error && <p className="text-sm text-rose-600">{error}</p>}

        <div className="grid gap-5 md:grid-cols-2">
          {projects.map((project) => (
            <ProjectCard
              key={projectId(project)}
              project={project}
              onChanged={loadProjects}
            />
          ))}
          {projects.length === 0 && !error && (
            <p className="text-stone-600">No projects published yet.</p>
          )}
        </div>
      </div>
    </main>
  );
};

export default Projects;
