import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";

const API = import.meta.env.VITE_API_URL;

const RoadmapCreate = () => {
  const [formData, setFormData] = useState({
    goal: "",
    skillLevel: "Beginner",
    availableTimePerWeek: "5",
    learningStyle: "Self-paced",
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const generateRoadmap = async (event) => {
    event.preventDefault();
    if (!formData.goal.trim()) {
      toast.error("Please enter a goal");
      return;
    }

    setLoading(true);
    try {
      const { data } = await axios.post(`${API}/api/roadmap`, {
        ...formData,
        goal: formData.goal.trim(),
      });
      toast.success("Roadmap generated and saved!");
      const savedId = data.savedRoadmap?._id;
      navigate(savedId ? `/roadmap/${savedId}/view` : "/roadmap");
    } catch (error) {
      const message = error.response?.data?.message;
      toast.error(message || "Could not generate roadmap. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-stone-50 text-stone-700 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl md:text-3xl font-bold text-stone-900">
            Create personalized roadmap
          </h2>
          <Link to="/roadmap" className="text-sm text-amber-700 hover:underline">
            My roadmaps
          </Link>
        </div>

        <form
          onSubmit={generateRoadmap}
          className="bg-beige-50/70 border border-stone-200 rounded-2xl p-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Goal / career goal
              </label>
              <input
                type="text"
                name="goal"
                value={formData.goal}
                onChange={handleChange}
                placeholder="e.g. Frontend Developer, Data Scientist"
                className="w-full px-3 py-2 bg-beige-50 border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Current skill level
              </label>
              <select
                name="skillLevel"
                value={formData.skillLevel}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-beige-50 border border-stone-200 rounded-md text-stone-700"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Hours available per week
              </label>
              <input
                type="number"
                name="availableTimePerWeek"
                value={formData.availableTimePerWeek}
                onChange={handleChange}
                min="1"
                max="40"
                className="w-full px-3 py-2 bg-beige-50 border border-stone-200 rounded-md text-stone-700"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-stone-700 mb-2">
                Learning style
              </label>
              <select
                name="learningStyle"
                value={formData.learningStyle}
                onChange={handleChange}
                className="w-full px-3 py-2 bg-beige-50 border border-stone-200 rounded-md text-stone-700"
              >
                <option value="Self-paced">Self-paced</option>
                <option value="Structured">Structured courses</option>
                <option value="Project-based">Project-based</option>
                <option value="Mentor-led">Mentor-led</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`mt-8 w-full py-3 rounded-xl font-semibold text-white ${
              loading
                ? "bg-emerald-700/60 cursor-not-allowed"
                : "bg-gradient-to-r from-emerald-700 to-emerald-700 hover:opacity-90"
            }`}
          >
            {loading ? "Generating roadmap..." : "Generate my roadmap"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default RoadmapCreate;
