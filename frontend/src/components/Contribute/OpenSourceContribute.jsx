import { useState, useEffect, useRef } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Github } from "lucide-react";
import { motion } from "framer-motion";

const languages = [
  "javascript",
  "python",
  "java",
  "typescript",
  "go",
  "cpp",
  "rust",
  "php",
  "csharp",
];

const OpenSourceContribute = () => {
  const [language, setLanguage] = useState("javascript");
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const abortControllerRef = useRef(null);

  useEffect(() => {
    // Abort the previous request whenever the selected language changes.
    if (abortControllerRef.current) abortControllerRef.current.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const fetchIssues = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await fetch(
          `${
            import.meta.env.VITE_API_URL
          }/api/contribute/opensource?tech=${encodeURIComponent(
            language
          )}&page=1&perPage=20`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Failed to fetch issues");
        const data = await res.json();
        if (controller.signal.aborted) return;
        setIssues(Array.isArray(data?.items) ? data.items : []);
      } catch (err) {
        if (err?.name === "AbortError" || controller.signal.aborted) return;
        setError("Unable to fetch issues. Try again later!");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchIssues();
    return () => controller.abort();
  }, [language]);

  const getRepoUrl = (issue) =>
    issue?.repository_url || issue?.repository?.html_url || "";

  const getRepoName = (issue) => {
    const url = getRepoUrl(issue);
    if (!url) return "Repository unavailable";
    return url.replace(/\/$/, "").split("/").slice(-2).join("/");
  };

  return (
    <div className="pt-[80px] min-h-screen bg-gradient-to-b from-[#faf8f4] via-[#faf8f4] to-[#faf8f4] text-stone-700 flex flex-col items-center py-10 px-4 relative overflow-hidden">
      
      {/* Title */}
      <motion.h1
        className="text-3xl md:text-4xl font-bold mb-6 text-stone-700 text-center"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        🧭 Explore Open Source Issues
      </motion.h1>

      {/* Language Dropdown */}
      <div className="mb-8 w-full max-w-xs">
        <Select onValueChange={(val) => setLanguage(val)} defaultValue={language}>
          <SelectTrigger className="w-full bg-beige-50/70 border border-stone-200 text-stone-700">
            <SelectValue placeholder="Select language" />
          </SelectTrigger>
          <SelectContent className="bg-beige-50 border border-stone-200">
            {languages.map((lang) => (
              <SelectItem key={lang} value={lang}>
                {lang.toUpperCase()}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Loader */}
      {loading && (
        <div className="flex items-center justify-center mt-10">
          <Loader2 className="animate-spin text-stone-700 w-8 h-8" />
        </div>
      )}

      {/* Error */}
      {error && (
        <p className="text-rose-600 font-medium mt-4">{error}</p>
      )}

      {/* Issues Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 w-full max-w-6xl">
        {!loading &&
          issues.map((issue, index) => (
            <motion.div
              key={issue.id || index}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.03 }}
            >
              <Card className="rounded-2xl bg-beige-50/70 backdrop-blur border border-stone-200 hover:border-stone-200 transition-all hover:-translate-y-1">
                
                <CardHeader>
                  <div className="flex justify-between items-start gap-3">
                    <a
                      href={issue.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1"
                    >
                      <CardTitle className="text-lg font-semibold text-stone-700 hover:text-emerald-700 transition line-clamp-1">
                        {issue.title}
                      </CardTitle>
                    </a>
                    <span className="text-xs text-stone-600 whitespace-nowrap">
                      {new Date(issue.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-sm text-stone-700 flex items-center mt-2 gap-1">
                    <Github size={18} />
                    {getRepoUrl(issue) ? (
                      <a
                        href={getRepoUrl(issue).replace(
                          "api.github.com/repos",
                          "github.com"
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-700 hover:underline truncate"
                      >
                        {getRepoName(issue)}
                      </a>
                    ) : (
                      <span className="text-stone-600">
                        Repository unavailable
                      </span>
                    )}
                  </p>
                </CardHeader>

                <CardContent>
                  {/* Description */}
                  <p className="text-sm text-stone-700 mb-4 line-clamp-3">
                    {issue.body || "No description available."}
                  </p>

                  {/* Labels */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {issue.labels?.length > 0 ? (
                      issue.labels.map((label) => (
                        <span
                          key={label.id}
                          className="px-2 py-1 text-xs rounded-md font-semibold"
                          style={{
                            backgroundColor: `#${label.color || "ddd"}`,
                            color: "#000",
                          }}
                        >
                          {label.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-stone-600 text-xs">
                        No labels
                      </span>
                    )}
                  </div>

                  {/* Author */}
                  <div className="flex items-center gap-2 mb-4">
                    <img
                      src={issue.user?.avatar_url}
                      alt={issue.user?.login}
                      className="w-8 h-8 rounded-full border border-stone-200"
                    />
                    <a
                      href={issue.user?.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-medium text-stone-700 hover:text-emerald-700"
                    >
                      {issue.user?.login}
                    </a>
                  </div>

                  {/* Assigned Developers */}
                  <div className="bg-rose-50 text-rose-600 text-sm py-1.5 rounded-lg text-center font-medium mb-4 border border-rose-300">
                    Assigned Developers: {issue.assignees?.length || 0}
                  </div>

                  {/* View Button */}
                  <Button
                    asChild
                    className="w-full bg-emerald-700 hover:bg-emerald-700 text-white"
                  >
                    <a
                      href={issue.html_url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View Issue
                    </a>
                  </Button>
                </CardContent>
              </Card>
            </motion.div>
          ))}
      </div>

      {/* No Data */}
      {!loading && issues.length === 0 && (
        <p className="mt-10 text-stone-700 text-center font-medium">
          😕 No issues found for {language.toUpperCase()}.
        </p>
      )}
    </div>
  );
};

export default OpenSourceContribute;
