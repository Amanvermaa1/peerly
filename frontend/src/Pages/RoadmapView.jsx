import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";

const API = import.meta.env.VITE_API_URL;

const RoadmapView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [roadmap, setRoadmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [completedStages, setCompletedStages] = useState(() => new Set());
  const [savingProgress, setSavingProgress] = useState(false);

  const stages = useMemo(
    () =>
      Array.isArray(roadmap?.roadmap)
        ? roadmap.roadmap
        : Array.isArray(roadmap?.roadmap?.stages)
          ? roadmap.roadmap.stages
          : [],
    [roadmap]
  );

  const loadRoadmap = useCallback(async () => {
    setLoading(true);
    setNotFound(false);
    try {
      const { data } = await axios.get(`${API}/api/roadmap/${id}`);
      const loaded = data.roadmap;
      setRoadmap(loaded);
      const total = Array.isArray(loaded?.roadmap) ? loaded.roadmap.length : 0;
      const done = Math.round(((loaded?.completionPercentage || 0) / 100) * total);
      setCompletedStages(new Set(Array.from({ length: done }, (_, index) => index)));
    } catch (error) {
      if (error.response?.status === 404) setNotFound(true);
      else toast.error(error.response?.data?.message || "Could not load roadmap");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadRoadmap();
  }, [loadRoadmap]);

  const persistProgress = async (nextCompleted) => {
    const percentage = stages.length
      ? Math.round((nextCompleted.size / stages.length) * 100)
      : 0;
    setSavingProgress(true);
    try {
      const { data } = await axios.patch(
        `${API}/api/roadmap/${id}/progress`,
        { completionPercentage: percentage }
      );
      setRoadmap(data.roadmap);
      toast.success("Progress saved");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not save progress");
      await loadRoadmap();
    } finally {
      setSavingProgress(false);
    }
  };

  const toggleStage = (index) => {
    const next = new Set(completedStages);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setCompletedStages(next);
    persistProgress(next);
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this roadmap? This cannot be undone.")) return;
    try {
      await axios.delete(`${API}/api/roadmap/${id}`);
      toast.success("Roadmap deleted");
      navigate("/roadmap");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not delete roadmap");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 text-stone-700 p-6">
        <p className="text-center text-stone-700 mt-20">Loading roadmap...</p>
      </div>
    );
  }

  if (notFound || !roadmap) {
    return (
      <div className="min-h-screen bg-stone-50 text-stone-700 p-6">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-2xl font-bold text-stone-900 mb-4">Roadmap not found</h2>
          <p className="text-stone-700 mb-4">
            It may have been deleted or belong to another account.
          </p>
          <Link
            to="/roadmap"
            className="inline-block px-4 py-2 bg-beige-50 rounded-lg hover:bg-beige-50 text-stone-900"
          >
            Back to roadmaps
          </Link>
        </div>
      </div>
    );
  }

  const percentage = stages.length
    ? Math.round((completedStages.size / stages.length) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-stone-50 text-stone-700 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-stone-900 mb-2">
              {roadmap.goal || "Learning roadmap"}
            </h1>
            <p className="text-stone-700">
              {roadmap.skillLevel} • {roadmap.availableTimePerWeek}h/week •{" "}
              {roadmap.learningStyle}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              to="/roadmap"
              className="px-4 py-2 bg-beige-50 rounded-lg hover:bg-beige-50 text-sm"
            >
              All roadmaps
            </Link>
            <button
              onClick={handleDelete}
              className="px-4 py-2 bg-rose-100 text-rose-700 rounded-lg hover:bg-rose-200 text-sm"
            >
              Delete
            </button>
          </div>
        </div>

        <div className="mb-10">
          <div className="flex justify-between text-xs text-stone-700 mb-2">
            <span>Progress</span>
            <span>
              {percentage}% ({completedStages.size}/{stages.length} stages)
              {savingProgress ? " • saving..." : ""}
            </span>
          </div>
          <div className="bg-stone-100/70 rounded-full h-2">
            <div
              className="bg-amber-600 h-2 rounded-full transition-all"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>

        {stages.length === 0 ? (
          <p className="text-stone-700">This roadmap has no stages.</p>
        ) : (
          <div className="space-y-6">
            {stages.map((stage, index) => {
              const complete = completedStages.has(index);
              return (
                <div
                  key={`${stage.stage || "stage"}-${index}`}
                  className={`bg-beige-50/80 border rounded-2xl p-6 transition ${
                    complete
                      ? "border-green-600/50 opacity-80"
                      : "border-stone-200 hover:border-amber-600/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-4 mb-4">
                    <div>
                      <h3 className="text-lg font-semibold text-stone-900">
                        {index + 1}. {stage.stage || "Untitled stage"}
                      </h3>
                      <p className="text-sm text-stone-700">
                        {stage.duration}
                        {stage.difficulty_level ? ` • ${stage.difficulty_level}` : ""}
                      </p>
                    </div>
                    <button
                      onClick={() => toggleStage(index)}
                      disabled={savingProgress}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
                        complete
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-beige-50 text-stone-700 hover:bg-beige-50"
                      } disabled:opacity-50`}
                    >
                      {complete ? "✓ Completed" : "Mark complete"}
                    </button>
                  </div>

                  {stage.description && (
                    <p className="text-stone-700 mb-4">{stage.description}</p>
                  )}

                  {Array.isArray(stage.topics_to_learn) &&
                    stage.topics_to_learn.length > 0 && (
                      <div className="mb-4">
                        <p className="text-xs text-stone-600 mb-2">Topics to learn</p>
                        <div className="flex flex-wrap gap-2">
                          {stage.topics_to_learn.map((topic, topicIndex) => (
                            <span
                              key={`${topic}-${topicIndex}`}
                              className="px-3 py-1 rounded-full bg-amber-600/20 text-amber-700 text-xs"
                            >
                              {typeof topic === "string" ? topic : JSON.stringify(topic)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                  {Array.isArray(stage.action_steps) &&
                    stage.action_steps.length > 0 && (
                      <div className="mb-4">
                        <p className="text-xs text-stone-600 mb-2">Action steps</p>
                        <ul className="list-disc list-inside space-y-1 text-sm text-stone-700">
                          {stage.action_steps.map((step, stepIndex) => (
                            <li key={`${step}-${stepIndex}`}>
                              {typeof step === "string" ? step : JSON.stringify(step)}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                  {stage.motivation_reminder && (
                    <div className="mt-4 p-4 bg-amber-600/20 rounded-xl border border-amber-600/30">
                      <p className="text-sm text-amber-700 italic">
                        {stage.motivation_reminder}
                      </p>
                    </div>
                  )}

                  {Array.isArray(stage.resources) && stage.resources.length > 0 && (
                    <div className="mt-4">
                      <p className="text-xs text-stone-600 mb-2">Resources</p>
                      <ul className="list-disc list-inside space-y-1 text-sm">
                        {stage.resources.map((resource, resourceIndex) => {
                          const label =
                            typeof resource === "string"
                              ? resource
                              : resource?.title || resource?.name || `Resource ${resourceIndex + 1}`;
                          const href =
                            typeof resource === "string"
                              ? resource.startsWith("http")
                                ? resource
                                : "#"
                              : resource?.url || "#";
                          return (
                            <li key={`${label}-${resourceIndex}`}>
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-amber-700 hover:text-amber-700"
                              >
                                {label}
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  {stage.expected_outcome && (
                    <div className="mt-4 p-3 bg-stone-100/70 rounded-xl">
                      <p className="text-sm text-stone-700">
                        <strong>Outcome:</strong> {stage.expected_outcome}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default RoadmapView;
