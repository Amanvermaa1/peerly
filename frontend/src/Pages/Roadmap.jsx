import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";

const API = import.meta.env.VITE_API_URL;

const stageCount = (roadmap) =>
  Array.isArray(roadmap?.roadmap)
    ? roadmap.roadmap.length
    : Array.isArray(roadmap?.roadmap?.stages)
      ? roadmap.roadmap.stages.length
      : 0;

const Roadmap = () => {
  const [roadmaps, setRoadmaps] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRoadmaps = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await axios.get(`${API}/api/roadmap`);
      setRoadmaps(Array.isArray(data.roadmaps) ? data.roadmaps : []);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not load roadmaps");
      setRoadmaps([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoadmaps();
  }, [fetchRoadmaps]);

  const handleDelete = async (roadmapId) => {
    if (!window.confirm("Delete this roadmap? This cannot be undone.")) return;
    try {
      await axios.delete(`${API}/api/roadmap/${roadmapId}`);
      setRoadmaps((current) => current.filter((r) => r._id !== roadmapId));
      toast.success("Roadmap deleted");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not delete roadmap");
    }
  };

  const handleExport = (roadmap) => {
    const blob = new Blob([JSON.stringify(roadmap, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `roadmap-${String(roadmap.goal || "plan")
      .replace(/[^a-z0-9]+/gi, "-")
      .toLowerCase()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 text-stone-700 p-6">
        <p className="text-center text-stone-700 mt-20">Loading roadmaps...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-700 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl md:text-4xl font-bold text-stone-900 mb-2">
              🗺️ My Roadmaps
            </h1>
            <p className="text-stone-700">
              Personalized learning paths saved to your account
            </p>
          </div>
          <Link
            to="/roadmap/create"
            className="px-5 py-2.5 bg-gradient-to-r from-emerald-700 to-emerald-700 text-white rounded-xl font-medium hover:opacity-90"
          >
            + New roadmap
          </Link>
        </div>

        {roadmaps.length === 0 ? (
          <div className="text-center py-16">
            <h2 className="text-2xl font-bold mb-4">No roadmaps yet</h2>
            <p className="text-stone-700 mb-8">
              Generate your first personalized roadmap to track your learning journey.
            </p>
            <Link
              to="/roadmap/create"
              className="inline-block px-6 py-3 bg-gradient-to-r from-emerald-700 to-emerald-700 text-white rounded-xl font-medium"
            >
              Create roadmap
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {roadmaps.map((roadmap) => (
              <div
                key={roadmap._id}
                className="bg-beige-50/80 border border-stone-200 rounded-2xl p-6 hover:border-amber-600/50 transition"
              >
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-stone-900">
                      {roadmap.goal || "Learning roadmap"}
                    </h3>
                    <p className="text-sm text-stone-700">
                      {roadmap.skillLevel} • {roadmap.availableTimePerWeek}h/wk •{" "}
                      {roadmap.learningStyle}
                    </p>
                  </div>
                  <button
                    onClick={() => handleDelete(roadmap._id)}
                    className="text-rose-600 hover:text-rose-700 text-sm"
                    title="Delete roadmap"
                  >
                    ❌
                  </button>
                </div>

                <div className="mb-5">
                  <div className="flex justify-between text-xs text-stone-700 mb-2">
                    <span>Progress</span>
                    <span>{roadmap.completionPercentage || 0}%</span>
                  </div>
                  <div className="bg-stone-100/70 rounded-full h-2">
                    <div
                      className="bg-amber-600 h-2 rounded-full transition-all"
                      style={{ width: `${roadmap.completionPercentage || 0}%` }}
                    />
                  </div>
                </div>

                <p className="text-xs text-stone-600">Stages</p>
                <p className="text-lg font-medium text-stone-900 mb-4">
                  {stageCount(roadmap)} stages
                </p>

                <div className="flex gap-2">
                  <Link
                    to={`/roadmap/${roadmap._id}/view`}
                    className="flex-1 text-center px-4 py-2 bg-gradient-to-r from-emerald-700 to-amber-500 text-white rounded-lg font-medium"
                  >
                    View roadmap
                  </Link>
                  <button
                    onClick={() => handleExport(roadmap)}
                    className="px-3 py-2 bg-beige-50 rounded-lg hover:bg-beige-50 text-sm"
                    title="Export as JSON"
                  >
                    ⬇︎
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Roadmap;
