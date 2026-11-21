import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import CalendarHeatmap from "react-calendar-heatmap";
import "react-calendar-heatmap/dist/styles.css";
import { FaChevronDown, FaChevronUp } from "react-icons/fa";
import { Button } from "../ui/button";
import DSATopicAnalysis from "./DSATopicAnalysis";
import Stats from "./Stats";

const LeetCodeStats = () => {
  const [data, setData] = useState(null);
  const [heatmapData, setHeatmapData] = useState([]);
  const [showMore, setShowMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Initial fetch is cached; a refresh is only triggered by the button.
  const fetchData = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError(null);
    try {
      const response = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/profile/leetcode${refresh ? "?refresh=true" : ""}`
      );
      const result = response.data || {};
      setData(result);

      const calendar = result.submissionCalendar;
      if (calendar && typeof calendar === "object" && !Array.isArray(calendar)) {
        setHeatmapData(
          Object.entries(calendar)
            .filter(([timestamp]) => Number.isFinite(Number(timestamp)))
            .map(([timestamp, count]) => ({
              date: new Date(Number(timestamp) * 1000).toISOString().split("T")[0],
              count: Number(count) || 0,
            }))
        );
      } else {
        setHeatmapData([]);
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || "Failed to load LeetCode data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData(false);
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[280px] bg-beige-50 border border-stone-200 rounded-2xl">
        <p className="text-stone-700 animate-pulse text-sm">Loading LeetCode analytics…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 min-h-[280px] bg-beige-50 border border-rose-300 rounded-2xl">
        <p className="text-rose-600 text-sm">{error}</p>
        <Button onClick={() => fetchData(true)} disabled={refreshing}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => fetchData(true)} disabled={refreshing}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
          <StatCard
            title="Total Questions Solved"
            value={
              Array.isArray(data?.stats)
                ? data.stats.find((s) => s.difficulty === "All")?.count || 0
                : 0
            }
          />
          <StatCard title="Active Days" value={heatmapData.length} />
        </div>

        <div className="lg:col-span-3 bg-beige-50 border border-stone-200 rounded-2xl p-5 shadow-lg">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-stone-700 font-semibold">Submission Activity</h3>
            <span className="text-xs text-stone-600">Last 12 months</span>
          </div>

          <div className="overflow-x-auto">
            <div className="bg-beige-50 border border-stone-200 rounded-xl p-4 min-w-[720px]">
              <CalendarHeatmap
                startDate={new Date(new Date().setDate(new Date().getDate() - 365))}
                endDate={new Date()}
                values={heatmapData}
                gutterSize={3}
                classForValue={(value) => {
                  if (!value || value.count === 0) return "fill-stone-300";
                  if (value.count === 1) return "fill-green-900/40";
                  if (value.count === 2) return "fill-green-800/60";
                  if (value.count === 3) return "fill-green-700";
                  if (value.count === 4) return "fill-green-600";
                  return "fill-green-500";
                }}
              />
            </div>
          </div>

          <div className="flex items-center gap-4 mt-4 text-xs text-stone-700">
            <span>Less</span>
            <div className="flex gap-1">
              <span className="w-3 h-3 bg-beige-50 rounded-sm" />
              <span className="w-3 h-3 bg-green-900 rounded-sm" />
              <span className="w-3 h-3 bg-green-700 rounded-sm" />
              <span className="w-3 h-3 bg-green-500 rounded-sm" />
            </div>
            <span>More</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <AwardsSection
          badges={Array.isArray(data?.awards) ? data.awards : []}
          showMore={showMore}
          setShowMore={setShowMore}
        />
        <div className="bg-beige-50 border border-stone-200 rounded-2xl p-5 shadow-lg">
          <Stats data={data?.stats} />
        </div>
      </div>

      <div className="bg-beige-50 border border-stone-200 rounded-2xl p-5 shadow-lg">
        <DSATopicAnalysis topicData={data?.topicAnalysisStats?.topicWiseDistribution || []} />
      </div>
    </div>
  );
};

const StatCard = ({ title, value }) => (
  <div className="flex flex-col items-center justify-center gap-2 bg-beige-50 border border-stone-200 rounded-2xl p-6 shadow-lg">
    <p className="text-sm text-stone-900">{title}</p>
    <span className="text-5xl font-extrabold text-stone-700">{value}</span>
  </div>
);

const AwardsSection = ({ badges, showMore, setShowMore }) => (
  <div className="bg-beige-50 border border-stone-200 rounded-2xl p-5 shadow-lg">
    <div className="flex justify-between items-center mb-4">
      <h3 className="text-stone-700 font-semibold">Awards</h3>
      <span className="text-sm text-stone-700">{badges.length}</span>
    </div>

    {badges.length > 0 ? (
      <div className="flex flex-wrap justify-center gap-4">
        {badges
          .slice(0, showMore ? badges.length : 4)
          .map((badge, index) => (
            <img
              key={`${badge?.name || "badge"}-${index}`}
              src={badge?.icon}
              alt={badge?.name || "Award"}
              className="w-16 h-16 rounded-lg bg-beige-50 p-2"
              onError={(e) => (e.target.src = "https://via.placeholder.com/64")}
            />
          ))}
      </div>
    ) : (
      <p className="text-stone-600 text-sm text-center">No awards yet</p>
    )}

    {badges.length > 4 && (
      <button
        onClick={() => setShowMore(!showMore)}
        className="mt-4 flex items-center justify-center gap-2 text-sm text-emerald-700 hover:text-emerald-700 w-full"
      >
        {showMore ? "Show less" : "Show more"}
        {showMore ? <FaChevronUp /> : <FaChevronDown />}
      </button>
    )}
  </div>
);

export default LeetCodeStats;
