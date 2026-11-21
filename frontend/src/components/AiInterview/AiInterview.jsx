import axios from "axios";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useParams, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { toast } from "react-toastify";
import { setSingleInterview } from "../../Features/Auth/interviewSlice";

const AiInterview = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { interviewId } = useParams();
  const singleInterview = useSelector(
    (state) => state.interview.singleInterview
  );
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    const fetchInterviewData = async () => {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/aiinterview/get/${interviewId}`
        );
        dispatch(setSingleInterview(response.data));
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Failed to load interview details."
        );
      }
    };
    fetchInterviewData();
  }, [dispatch, interviewId]);

  const handleRetryInterview = async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/aiinterview/reset/${interviewId}`
      );
      toast.success("Interview reset. Good luck!", {
        position: "top-right",
        autoClose: 2000,
      });
      navigate(`/AI-Interivew/${interviewId}/start`);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to reset interview. Please try again.",
        { position: "top-right", autoClose: 3000 }
      );
    } finally {
      setRetrying(false);
    }
  };

  const handleStartInterview = () => {
    if (singleInterview?.finalScore) {
      handleRetryInterview();
    } else {
      navigate(`/AI-Interivew/${interviewId}/start`);
    }
  };

  return (
    <motion.div
      className="min-h-screen pt-[80px] bg-gradient-to-b from-[#faf8f4] via-[#faf8f4] to-[#faf8f4] p-6"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      {/* Header */}
      <div className="text-center mb-10">
        <h1 className="text-4xl font-bold text-stone-700 mb-3">
          AI Interview Details
        </h1>
        <p className="text-lg text-stone-700">
          Review your interview before starting
        </p>
      </div>

      {/* Main Card */}
      <motion.div
        className="max-w-4xl mx-auto bg-beige-50/70 backdrop-blur border border-stone-200 rounded-2xl overflow-hidden"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
      >
        {/* Card Header */}
        <div className="bg-gradient-to-r from-emerald-700 to-amber-500 p-6">
          <div className="flex flex-col sm:flex-row justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white">
                {singleInterview?.jobRole || "Interview Position"}
              </h2>
              <p className="text-emerald-900">
                {singleInterview?.experienceLevel || 0} years experience
                required
              </p>
            </div>
            <div className="bg-beige-50/20 px-4 py-2 rounded-full self-start">
              <span className="text-white font-medium">
                {singleInterview?.questions?.length || 0} Questions
              </span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Info Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
            {[
              {
                title: "Scheduled Date",
                value: singleInterview?.createdAt
                  ? new Date(singleInterview.createdAt).toLocaleDateString(
                      "en-US",
                      {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      }
                    )
                  : "Not specified",
              },
              {
                title: "Estimated Duration",
                value: singleInterview?.questions?.length
                  ? `${Math.ceil(
                      singleInterview.questions.length * 2.5
                    )} minutes`
                  : "Not specified",
              },
              {
                title: "Current Status",
                badge: singleInterview?.finalScore
                  ? {
                      text: `Completed (${singleInterview.finalScore}%)`,
                      color: "green",
                    }
                  : { text: "Not Started", color: "yellow" },
              },
              {
                title: "Difficulty",
                badge:
                  singleInterview?.experienceLevel >= 5
                    ? { text: "Advanced", color: "red" }
                    : singleInterview?.experienceLevel >= 3
                    ? { text: "Intermediate", color: "purple" }
                    : { text: "Beginner", color: "green" },
              },
            ].map((item, i) => (
              <div
                key={i}
                className="bg-beige-50/80 border border-stone-200 rounded-xl p-5"
              >
                <h3 className="text-lg font-semibold text-stone-700 mb-2">
                  {item.title}
                </h3>
                {item.badge ? (
                  <span
                    className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                      item.badge.color === "green"
                        ? "bg-emerald-50 text-emerald-700"
                        : item.badge.color === "yellow"
                        ? "bg-amber-600/20 text-amber-700"
                        : item.badge.color === "red"
                        ? "bg-rose-50 text-rose-700"
                        : "bg-amber-600/20 text-amber-700"
                    }`}
                  >
                    {item.badge.text}
                  </span>
                ) : (
                  <p className="text-stone-700">{item.value}</p>
                )}
              </div>
            ))}
          </div>

          {/* Job Description */}
          <div className="mb-10">
            <h3 className="text-xl font-semibold text-stone-700 mb-4">
              Job Description
            </h3>
            <div className="bg-beige-50/80 border border-stone-200 rounded-xl p-5">
              <p className="text-stone-700 whitespace-pre-line">
                {singleInterview?.jobDescription ||
                  "No job description provided."}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-stone-200">
            <motion.button
              onClick={handleStartInterview}
              disabled={retrying}
              whileHover={{ scale: retrying ? 1 : 1.02 }}
              whileTap={{ scale: retrying ? 1 : 0.98 }}
              className="flex-1 bg-emerald-700 hover:bg-emerald-700 text-white py-3 rounded-xl font-medium text-lg shadow-lg disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {retrying
                ? "Resetting..."
                : singleInterview?.finalScore
                ? "Retry Interview"
                : "Begin Interview"}
            </motion.button>

            <motion.button
              onClick={() => navigate(-1)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="flex-1 bg-beige-50 border border-stone-200 hover:bg-beige-50 text-stone-700 py-3 rounded-xl font-medium text-lg"
            >
              Go Back
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default AiInterview;
