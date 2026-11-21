import { setUserInterviews } from "../../Features/Auth/interviewSlice";

import axios from "axios";
import { motion } from "framer-motion";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FiTrash2 } from "react-icons/fi";
import { Button } from "../ui/button";

export default function InterviewDashBord() {
  const dispatch = useDispatch();
  const userInterviewList = useSelector(
    (state) => state.interview.userInterviews
  );

  useEffect(() => {
    const fetchAllInterview = async () => {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/aiinterview/getUserInterviews`
        );
        dispatch(setUserInterviews(response.data || []));
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Failed to load interviews."
        );
      }
    };
    fetchAllInterview();
  }, [dispatch]);

  const formatDate = (value) => {
    if (!value) return "Date unavailable";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date unavailable";
    return date.toISOString().split("T")[0];
  };

  const handleDeleteInterview = async (interviewId) => {
    if (!window.confirm("Are you sure you want to delete this interview?")) {
      return;
    }
    try {
      await axios.delete(
        `${import.meta.env.VITE_API_URL}/api/aiinterview/interview/${interviewId}`
      );
      dispatch(
        setUserInterviews(
          userInterviewList.filter((i) => i._id !== interviewId)
        )
      );
      toast.success("Interview deleted successfully!");
    } catch (error) {
      console.error(error);
      toast.error(
        error.response?.data?.message || "Failed to delete interview."
      );
    }
  };

  const interviews = Array.isArray(userInterviewList) ? userInterviewList : [];

  return (
    <div className="min-h-screen  bg-gradient-to-b from-[#faf8f4] via-[#faf8f4] to-[#faf8f4] p-6">
      
      {/* Title */}
      <motion.h1
        className="text-3xl font-bold text-center text-stone-700 mb-8"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        📋 Interview Dashboard
      </motion.h1>

      {/* CTA */}
      <div className="flex justify-center mb-10">
        <Link to="/AIJobForm">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="px-8 py-3 bg-emerald-700 hover:bg-emerald-700 text-white text-lg font-semibold rounded-xl shadow-lg transition"
          >
            Start New Interview
          </motion.button>
        </Link>
      </div>

      {/* Main Card */}
      <div className="max-w-5xl mx-auto bg-beige-50/70 backdrop-blur border border-stone-200 rounded-2xl p-6">
        <h2 className="text-2xl font-semibold text-stone-700 mb-6">
          📝 Interview List
        </h2>

        {interviews.length === 0 ? (
          <p className="text-center text-stone-700">
            No interviews found. Start your first interview now!
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {interviews.map((interview) => (
              <motion.div
                key={interview._id}
                whileHover={{ scale: 1.03 }}
                className="relative bg-beige-50/80 border border-stone-200 rounded-xl p-5 flex flex-col items-center transition hover:border-stone-200"
              >
                {/* Delete */}
                <Button
                  variant="ghost"
                  className="absolute top-2 right-2 text-rose-600 hover:text-rose-700"
                  onClick={() => handleDeleteInterview(interview._id)}
                >
                  <FiTrash2 size={18} />
                </Button>

                <h3 className="text-lg font-semibold text-stone-700 text-center">
                  {interview?.jobRole}
                </h3>

                <p className="text-sm text-stone-700 mt-1">
                  📅 {formatDate(interview?.updatedAt)}
                </p>

                <div className="mt-6 flex gap-3">
                  <Link to={`/AI-Interivew/${interview?._id}`}>
                    <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg shadow transition">
                      Start
                    </button>
                  </Link>

                  <Link to={`/AI-Interivew/${interview?._id}/score`}>
                    <button className="bg-yellow-500 hover:bg-yellow-600 text-stone-900 px-4 py-2 rounded-lg shadow transition">
                      Feedback
                    </button>
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
