import axios from "axios";
import CodeforcesData from "../Model/CodeforcesData.js";
import User from "../Model/User.js";

const CODEFORCES_URL = "https://codeforces.com/api";
const REQUEST_TIMEOUT = 10000;
const CACHE_TTL = 6 * 60 * 60 * 1000;

const fetchCodeforcesUserInfo = async (handle) => {
  const response = await axios.get(`${CODEFORCES_URL}/user.info`, {
    params: { handles: handle },
    timeout: REQUEST_TIMEOUT,
  });
  if (response.data?.status !== "OK" || !response.data.result?.length) {
    throw new Error("Codeforces user not found");
  }

  const user = response.data.result[0];
  return {
    rating: user.rating || 0,
    maxRating: user.maxRating || 0,
    rank: user.rank || "Unrated",
    maxRank: user.maxRank || "Unrated",
  };
};

/** Fetch user.status exactly once and reuse it for stats/calendar/tags. */
const fetchSubmissions = async (handle) => {
  const response = await axios.get(`${CODEFORCES_URL}/user.status`, {
    params: { handle },
    timeout: REQUEST_TIMEOUT,
  });
  if (response.data?.status !== "OK" || !Array.isArray(response.data.result)) {
    throw new Error("Codeforces submissions not found");
  }
  return response.data.result;
};

const buildStats = (submissions) => {
  const solvedProblems = new Set();
  const difficultyStats = { Easy: 0, Medium: 0, Hard: 0 };

  submissions.forEach((submission) => {
    if (
      submission.verdict === "OK" &&
      submission.problem?.rating &&
      submission.problem.contestId !== undefined &&
      submission.problem.index
    ) {
      const problemId = `${submission.problem.contestId}-${submission.problem.index}`;
      if (solvedProblems.has(problemId)) return;
      solvedProblems.add(problemId);

      if (submission.problem.rating <= 1200) difficultyStats.Easy++;
      else if (submission.problem.rating <= 2000) difficultyStats.Medium++;
      else difficultyStats.Hard++;
    }
  });

  return [
    { difficulty: "All", count: solvedProblems.size },
    { difficulty: "Easy", count: difficultyStats.Easy },
    { difficulty: "Medium", count: difficultyStats.Medium },
    { difficulty: "Hard", count: difficultyStats.Hard },
  ];
};

const buildCalendar = (submissions) => {
  const submissionCalendar = {};
  submissions.forEach((submission) => {
    if (submission.verdict === "OK" && submission.creationTimeSeconds) {
      const dayKey =
        Math.floor(submission.creationTimeSeconds / 86400) * 86400;
      submissionCalendar[dayKey] = (submissionCalendar[dayKey] || 0) + 1;
    }
  });
  return submissionCalendar;
};

const buildTopicStats = (submissions) => {
  const topicWiseDistribution = {};
  submissions.forEach((submission) => {
    if (submission.verdict === "OK" && Array.isArray(submission.problem?.tags)) {
      submission.problem.tags.forEach((tag) => {
        topicWiseDistribution[tag] = (topicWiseDistribution[tag] || 0) + 1;
      });
    }
  });
  return { topicWiseDistribution };
};

const getAllCodeforcesData = async (req, res) => {
  try {
    const userId = req.user.id;
    const refresh = req.query.refresh === "true";

    if (!userId) return res.status(400).json({ message: "User ID is required" });

    const user = await User.findById(userId);
    const handle = user?.platforms?.codeforces;
    if (typeof handle !== "string" || !handle.trim()) {
      return res.status(400).json({ message: "Codeforces handle not linked" });
    }
    const username = handle.trim();

    const cached = await CodeforcesData.findOne({ userId });
    const isCacheValid =
      cached &&
      !refresh &&
      Date.now() - new Date(cached.lastUpdated).getTime() < CACHE_TTL;

    if (isCacheValid) {
      return res.status(200).json(cached.data);
    }

    const [userInfo, submissions] = await Promise.all([
      fetchCodeforcesUserInfo(username),
      fetchSubmissions(username),
    ]);

    const finalData = {
      username,
      rating: userInfo.rating,
      maxRating: userInfo.maxRating,
      rank: userInfo.rank,
      maxRank: userInfo.maxRank,
      stats: buildStats(submissions),
      submissionCalendar: buildCalendar(submissions),
      topicAnalysisStats: buildTopicStats(submissions),
    };

    await CodeforcesData.findOneAndUpdate(
      { userId },
      { data: finalData, lastUpdated: new Date() },
      { upsert: true, new: true }
    );

    return res.status(200).json(finalData);
  } catch (error) {
    console.error("Codeforces Fetch Error:", error?.message);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export { getAllCodeforcesData };
