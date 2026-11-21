import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(
  /\/$/,
  ""
);

const EMPTY_FILTERS = { stack: "", groupId: "", search: "", sort: "recent" };

const Explore = () => {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [projects, setProjects] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([key, value]) => {
          if (value) params.set(key, value);
        });
        const { data } = await axios.get(`${API_BASE}/api/projects?${params}`);
        if (active) {
          setProjects(Array.isArray(data) ? data : []);
          setError("");
        }
      } catch (loadError) {
        console.error("Explore load failed:", loadError);
        if (active) setError("Could not load projects.");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [filters]);

  const update = (event) =>
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }));

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-24">
      <div className="mx-auto max-w-6xl space-y-8">
        <header>
          <h1 className="text-3xl font-bold text-stone-900">Explore projects</h1>
          <p className="mt-2 text-stone-600">
            Find peer projects by stack or group, then open one to give feedback.
          </p>
        </header>

        <div className="grid gap-3 rounded-2xl border border-stone-200 bg-beige-50 p-5 md:grid-cols-4">
          <input
            name="search"
            value={filters.search}
            onChange={update}
            placeholder="Search title or description"
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 md:col-span-2"
          />
          <input
            name="stack"
            value={filters.stack}
            onChange={update}
            placeholder="Stack, e.g. React"
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
          />
          <input
            name="groupId"
            value={filters.groupId}
            onChange={update}
            placeholder="Group ID"
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
          />
          <select
            name="sort"
            value={filters.sort}
            onChange={update}
            aria-label="Sort projects"
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900"
          >
            <option value="recent">Most recent</option>
            <option value="rating">Highest rated</option>
          </select>
          <button
            type="button"
            onClick={() => setFilters(EMPTY_FILTERS)}
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-700 md:col-span-4"
          >
            Clear filters
          </button>
        </div>

        {error && <p className="text-sm text-rose-600">{error}</p>}
        {loading && <p className="text-sm text-stone-600">Loading projects…</p>}

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Link
              key={project._id || project.id}
              to={`/project/${project._id || project.id}`}
              className="flex flex-col rounded-2xl border border-stone-200 bg-beige-50 p-5 shadow-sm transition hover:border-emerald-600"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-semibold text-stone-900">{project.title}</h2>
                <span className="whitespace-nowrap rounded-full bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-800">
                  ★ {project.feedbackCount ? Number(project.averageRating).toFixed(1) : "—"}
                </span>
              </div>
              <p className="mt-2 line-clamp-3 text-sm text-stone-700">
                {project.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {(project.techStack || []).map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-800"
                  >
                    {tech}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-xs text-stone-500">
                {project.feedbackCount || 0} reviews · {project.author || "Peerly member"}
              </p>
            </Link>
          ))}
          {!loading && projects.length === 0 && !error && (
            <p className="text-stone-600">No projects match these filters.</p>
          )}
        </div>
      </div>
    </main>
  );
};

export default Explore;
