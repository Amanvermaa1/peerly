/**
 * @deprecated Dead duplicate — the active implementation lives in
 * `Controller/CodeforcesController.js`. Kept only for backwards-compatible imports.
 */
import axios from "axios";

const CODEFORCES_URL = "https://codeforces.com/api";
const REQUEST_TIMEOUT = 10000;

const fetchCodeforcesUserInfo = async (username) => {
  const response = await axios.get(`${CODEFORCES_URL}/user.info`, {
    params: { handles: username },
    timeout: REQUEST_TIMEOUT,
  });
  if (response.data?.status !== "OK" || !response.data.result?.length) {
    throw new Error("User not found");
  }
  const user = response.data.result[0];
  return {
    rating: user.rating || 0,
    maxRating: user.maxRating || 0,
    rank: user.rank || "Unrated",
    maxRank: user.maxRank || "Unrated",
  };
};

const fetchCodeforcesStats = async (username) => {
  const response = await axios.get(`${CODEFORCES_URL}/user.status`, {
    params: { handle: username },
    timeout: REQUEST_TIMEOUT,
  });
  if (response.data?.status !== "OK" || !Array.isArray(response.data.result)) {
    throw new Error("User not found");
  }

  const solvedProblems = new Set();
  const difficultyStats = { Easy: 0, Medium: 0, Hard: 0 };
  response.data.result.forEach((submission) => {
    if (submission.verdict === "OK" && submission.problem?.rating) {
      const problemId = `${submission.problem.contestId}-${submission.problem.index}`;
      if (!solvedProblems.has(problemId)) {
        solvedProblems.add(problemId);
        if (submission.problem.rating <= 1200) difficultyStats.Easy++;
        else if (submission.problem.rating <= 2000) difficultyStats.Medium++;
        else difficultyStats.Hard++;
      }
    }
  });

  return {
    username,
    stats: [
      { difficulty: "All", count: solvedProblems.size },
      { difficulty: "Easy", count: difficultyStats.Easy },
      { difficulty: "Medium", count: difficultyStats.Medium },
      { difficulty: "Hard", count: difficultyStats.Hard },
    ],
  };
};

const fetchCodeforcesProblemTags = async (username) => {
  const response = await axios.get(`${CODEFORCES_URL}/user.status`, {
    params: { handle: username },
    timeout: REQUEST_TIMEOUT,
  });
  if (response.data?.status !== "OK" || !Array.isArray(response.data.result)) {
    throw new Error("User not found");
  }

  const topicWiseDistribution = {};
  response.data.result.forEach((submission) => {
    if (submission.verdict === "OK" && Array.isArray(submission.problem?.tags)) {
      submission.problem.tags.forEach((tag) => {
        topicWiseDistribution[tag] = (topicWiseDistribution[tag] || 0) + 1;
      });
    }
  });
  return { topicWiseDistribution };
};

const getCodeforcesDataForStructure = async (username) => {
  // No `res` object exists in this helper: return an error object instead.
  if (typeof username !== "string" || !username.trim()) {
    return { error: "Username is required" };
  }

  try {
    const handle = username.trim();
    const [userInfo, stats, topicAnalysisStats] = await Promise.all([
      fetchCodeforcesUserInfo(handle),
      fetchCodeforcesStats(handle),
      fetchCodeforcesProblemTags(handle),
    ]);

    return {
      rating: userInfo.rating,
      maxRating: userInfo.maxRating,
      rank: userInfo.rank,
      maxRank: userInfo.maxRank,
      stats: stats.stats,
      topicAnalysisStats,
    };
  } catch (error) {
    console.error("Error fetching Codeforces data:", error?.message);
    return { error: "Internal Server Error" };
  }
};

export { getCodeforcesDataForStructure };
