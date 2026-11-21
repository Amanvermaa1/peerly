import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import CalendarHeatmap from "react-calendar-heatmap";
import "react-calendar-heatmap/dist/styles.css";
import { Trophy } from "lucide-react";
import { Card, CardContent } from "../ui/card";
import { Button } from "../ui/button";
import DSATopicAnalysis from "./DSATopicAnalysis";
import Stats from "./Stats";

const CodeforcesProfile = () => {
  const [data, setData] = useState(null);
  const [heatmapData, setHeatmapData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // Initial load uses the cached data on the server; only the button forces a refresh.
  const fetchData = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError(null);
    try {
      const res = await axios.get(
        `${import.meta.env.VITE_API_URL}/api/profile/codeforces${refresh ? "?refresh=true" : ""}`
      );
      const result = res.data || {};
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
      setError(err.response?.data?.message || err.message || "Something went wrong");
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
        <p className="text-stone-700 animate-pulse text-sm">Loading Codeforces analytics…</p>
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

  const stats = Array.isArray(data?.stats) ? data.stats : [];
  const topicData = data?.topicAnalysisStats?.topicWiseDistribution || [];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => fetchData(true)} disabled={refreshing}>
          {refreshing ? "Refreshing…" : "Refresh"}
        </Button>
      </div>

      <div className="lg:grid lg:grid-cols-5 gap-4 space-y-4 lg:space-y-0">
        <div className="col-span-2 grid md:grid-cols-2 gap-4">
          <StatCard title="Total Questions" value={stats[0]?.count || 0} />
          <StatCard title="Total Active Days" value={heatmapData.length} />
        </div>

        <div className="lg:col-span-3 p-4 bg-beige-50 border rounded-lg shadow-sm">
          <div className="p-4 bg-stone-50 border rounded-lg shadow-sm">
            <CalendarHeatmap
              startDate={new Date(new Date().setDate(new Date().getDate() - 365))}
              endDate={new Date()}
              values={heatmapData}
              gutterSize={4}
              classForValue={(val) => {
                if (!val || val.count === 0) return "fill-stone-200";
                if (val.count === 1) return "fill-green-300";
                if (val.count === 2) return "fill-green-400";
                if (val.count === 3) return "fill-green-500";
                if (val.count === 4) return "fill-green-700";
                return "fill-green-900";
              }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card className="p-4 bg-beige-50 border shadow-sm">
          <h2 className="text-lg font-semibold text-center text-stone-600">Contest Ratings</h2>
          <CardContent className="flex flex-col items-center gap-4 mt-4">
            <div className="w-[100px] h-[100px] rounded-full bg-emerald-50 flex items-center justify-center">
              <Trophy className="w-12 h-12 text-emerald-700" />
            </div>
            <div className="flex flex-col items-center">
              <h3 className="text-4xl font-bold">{data?.rating || 0}</h3>
              <div className="text-sm text-center text-stone-600">
                <p>({data?.maxRating || 0})</p>
                <p className="capitalize">{data?.rank || "Unrated"}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Stats data={stats} />
      </div>

      <DSATopicAnalysis topicData={topicData} />
    </div>
  );
};

const StatCard = ({ title, value }) => (
  <div className="p-4 bg-beige-50 border rounded-lg shadow-sm flex flex-col items-center">
    <span className="text-stone-600 font-medium">{title}</span>
    <span className="text-4xl font-bold">{value}</span>
  </div>
);

export default CodeforcesProfile;
