import { useState } from "react";
import axios from "axios";
import {
  FaSpinner,
  FaCheckCircle,
  FaFilePdf,
  FaSearch,
  FaExternalLinkAlt,
} from "react-icons/fa";
import { FiUpload, FiAlertCircle } from "react-icons/fi";



function ATSResume() {
  const [file, setFile] = useState(null);
  const [fileName, setFileName] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState("");
  const [category, setCategory] = useState("React Developer");
  const [jobs, setJobs] = useState([]);

  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    const isPdf =
      selectedFile.type === "application/pdf" ||
      selectedFile.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setError("Only PDF files are supported.");
      setFile(null);
      setFileName("");
      event.target.value = "";
      return;
    }
    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("File is too large. Please upload a PDF smaller than 5MB.");
      setFile(null);
      setFileName("");
      event.target.value = "";
      return;
    }

    setFile(selectedFile);
    setFileName(selectedFile.name);
    setError("");
    setResponse(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!file) {
      setError("Please upload a resume (PDF format).");
      return;
    }
    if (!category.trim()) {
      setError("Please enter a target job category.");
      return;
    }

    setLoading(true);
    setError("");
    setResponse(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", category.trim());

      const res = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/resume/analyze`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      if (res.data?.success === false) {
        throw new Error(res.data.error || "Resume analysis failed.");
      }
      setResponse(res.data || {});

      // Job discovery is separate: a failure here must not discard the analysis.
      try {
        const jobRes = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/jobs?category=${encodeURIComponent(
            category.trim()
          )}`
        );
        setJobs(Array.isArray(jobRes.data) ? jobRes.data : []);
      } catch {
        setJobs([]);
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.message ||
          err.message ||
          "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const strengths = Array.isArray(response?.strengths) ? response.strengths : [];
  const suggestions = Array.isArray(response?.suggestions)
    ? response.suggestions
    : [];
  const missingKeywords = Array.isArray(response?.missingKeywords)
    ? response.missingKeywords
    : [];
  const parsedMatch = Number(response?.matchPercentage);
  const matchPercentage = Number.isFinite(parsedMatch)
    ? Math.min(100, Math.max(0, parsedMatch))
    : 0;

  return (
    <div className="min-h-screen  bg-gradient-to-b from-[#faf8f4] via-[#faf8f4] to-[#faf8f4] py-12 px-4">
      <div className="max-w-4xl mx-auto">

        {/* Upload Card */}
        <div className="bg-beige-50/70 backdrop-blur border border-stone-200 rounded-2xl mb-8">
          <div className="p-6 sm:p-8">
            <form onSubmit={handleSubmit} className="space-y-6">

              {/* File Upload */}
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">
                  Upload Your Resume (PDF)
                </label>

                <div className="flex justify-center px-6 pt-6 pb-6 border-2 border-dashed border-stone-200 rounded-xl bg-beige-50/50">
                  <div className="text-center space-y-2">
                    {file ? (
                      <div className="flex items-center justify-center gap-2">
                        <FaFilePdf className="h-10 w-10 text-rose-600" />
                        <span className="text-sm font-medium text-stone-700 truncate max-w-xs">
                          {fileName}
                        </span>
                      </div>
                    ) : (
                      <>
                        <FiUpload className="h-10 w-10 mx-auto text-stone-700" />
                        <div className="text-sm text-stone-700">
                          <label
                            htmlFor="file-upload"
                            className="cursor-pointer text-emerald-700 hover:underline"
                          >
                            Upload a file
                            <input
                              id="file-upload"
                              type="file"
                              accept="application/pdf"
                              onChange={handleFileChange}
                              className="sr-only"
                            />
                          </label>
                        </div>
                        <p className="text-xs text-stone-600">
                          PDF only, up to 5MB
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Job Category */}
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">
                  Target Job Category
                </label>
                <div className="relative">
                  <FaSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-600" />
                  <input
                    type="text"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 rounded-md bg-beige-50 border border-stone-200 text-stone-700 focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="bg-rose-50 border border-rose-300 rounded-lg p-4 flex gap-2">
                  <FiAlertCircle className="text-rose-600 mt-0.5" />
                  <p className="text-sm text-rose-700">{error}</p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={loading || !file}
                className={`w-full flex justify-center items-center py-3 rounded-md text-sm font-medium text-white transition ${
                  loading || !file
                    ? "bg-emerald-900 cursor-not-allowed"
                    : "bg-emerald-700 hover:bg-emerald-700"
                }`}
              >
                {loading ? (
                  <>
                    <FaSpinner className="animate-spin mr-2" />
                    Analyzing…
                  </>
                ) : (
                  "Analyze Resume & Find Jobs"
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Results */}
        {response && (
          <div className="space-y-8">

            {/* Analysis */}
            <div className="bg-beige-50/70 backdrop-blur border border-stone-200 rounded-2xl p-6 sm:p-8">
              <div className="flex items-center gap-3 mb-6">
                <FaCheckCircle className="text-green-400 h-6 w-6" />
                <h2 className="text-2xl font-bold text-stone-700">
                  Analysis Results
                </h2>
              </div>

              {/* Match */}
              <div className="mb-8">
                <div className="flex justify-between text-sm text-stone-700 mb-2">
                  <span>ATS Compatibility</span>
                  <span className="font-semibold text-emerald-700">
                    {matchPercentage}%
                  </span>
                </div>
                <div className="w-full bg-beige-50 rounded-full h-2.5">
                  <div
                    className={`h-2.5 rounded-full ${
                      matchPercentage >= 70
                        ? "bg-green-500"
                        : matchPercentage >= 40
                        ? "bg-yellow-500"
                        : "bg-red-500"
                    }`}
                    style={{ width: `${matchPercentage}%` }}
                  />
                </div>
              </div>

              {/* Strengths */}
              <Section title="Strengths" items={strengths} />

              {/* Missing */}
              <div className="mb-8">
                <h3 className="text-lg font-semibold text-stone-700 mb-3">
                  Missing Keywords
                </h3>
                <div className="flex flex-wrap gap-2">
                  {missingKeywords.length === 0 && (
                    <span className="text-sm text-stone-600">None reported</span>
                  )}
                  {missingKeywords.map((k, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 rounded-full text-xs bg-rose-50 text-rose-700 border border-rose-300"
                    >
                      {k}
                    </span>
                  ))}
                </div>
              </div>

              {/* Suggestions */}
              <Section title="Suggestions" items={suggestions} />

              {/* Summary */}
              <div>
                <h3 className="text-lg font-semibold text-stone-700 mb-3">
                  Summary
                </h3>
                <p className="text-stone-700 bg-beige-50/50 border border-stone-200 rounded-lg p-4">
                  {response.summary || "No summary available."}
                </p>
              </div>
            </div>

            {/* Jobs */}
            {jobs.length > 0 && (
              <div className="bg-beige-50/70 backdrop-blur border border-stone-200 rounded-2xl p-6 sm:p-8">
                <h2 className="text-2xl font-bold text-stone-700 mb-6">
                  Recommended Jobs
                </h2>
                <p className="mb-4 text-xs text-stone-500">
                  Experimental: listings are scraped from Internshala and may be
                  incomplete.
                </p>
                <div className="space-y-4">
                  {jobs.map((job, i) => (
                    <div
                      key={i}
                      className="p-5 rounded-lg bg-beige-50 border border-stone-200 hover:border-stone-200 transition"
                    >
                      <div className="flex gap-4">
                        <img
                          src={job.logo}
                          alt={job.company}
                          className="h-12 w-12 rounded bg-beige-50 p-1"
                        />
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-stone-700">
                            {job.title}
                          </h3>
                          <p className="text-sm text-stone-700">{job.company}</p>
                          <div className="text-sm text-stone-700 mt-1">
                            📍 {job.location} · 💰 {job.stipend}
                          </div>
                          <a
                            href={job.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center text-emerald-700 hover:underline mt-2"
                          >
                            View Job <FaExternalLinkAlt className="ml-1 h-3 w-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const Section = ({ title, items = [] }) => (
  <div className="mb-8">
    <h3 className="text-lg font-semibold text-stone-700 mb-3">{title}</h3>
    {items.length === 0 ? (
      <p className="text-sm text-stone-600">Nothing to show.</p>
    ) : (
      <ul className="space-y-2">
        {items.map((item, i) => (
          <li key={i} className="text-stone-700 text-sm">
            • {item}
          </li>
        ))}
      </ul>
    )}
  </div>
);

export default ATSResume;
