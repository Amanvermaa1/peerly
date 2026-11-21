import axios from "axios";
import User from "../Model/User.js";
import LeetCodeData from "../Model/LeetCodeData.js";

const LEETCODE_URL = "https://leetcode.com/graphql";
const REQUEST_TIMEOUT = 10000;
const CACHE_TTL = 24 * 60 * 60 * 1000;
const HEADERS = {
  "Content-Type": "application/json",
  Referer: "https://leetcode.com",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
};

const fetchMatchedUser = async (query, username) => {
  const response = await axios.post(
    LEETCODE_URL,
    { query, variables: { username } },
    { headers: HEADERS, timeout: REQUEST_TIMEOUT }
  );
  if (!response.data?.data?.matchedUser) {
    throw new Error("LeetCode user not found");
  }
  return response.data.data.matchedUser;
};

const fetchLeetCodeStats = async (username) => {
  const user = await fetchMatchedUser(
    `query userProfile($username: String!) {
      matchedUser(username: $username) {
        username
        submitStatsGlobal {
          acSubmissionNum { difficulty count }
        }
      }
    }`,
    username
  );
  return user.submitStatsGlobal?.acSubmissionNum || [];
};

const fetchSubmissionCalendar = async (username) => {
  const user = await fetchMatchedUser(
    `query userProfile($username: String!) {
      matchedUser(username: $username) {
        username
        submissionCalendar
      }
    }`,
    username
  );
  const raw = user.submissionCalendar;
  if (typeof raw === "string") return JSON.parse(raw);
  return raw || {};
};

const fetchLeetCodeTopics = async (username) => {
  const user = await fetchMatchedUser(
    `query userProfile($username: String!) {
      matchedUser(username: $username) {
        username
        tagProblemCounts {
          advanced { tagName problemsSolved }
          intermediate { tagName problemsSolved }
          fundamental { tagName problemsSolved }
        }
      }
    }`,
    username
  );

  const { advanced, intermediate, fundamental } = user.tagProblemCounts || {};
  return [...(advanced || []), ...(intermediate || []), ...(fundamental || [])].reduce(
    (acc, topic) => {
      acc[topic.tagName] = (acc[topic.tagName] || 0) + topic.problemsSolved;
      return acc;
    },
    {}
  );
};

const fetchLeetCodeAwards = async (username) => {
  const user = await fetchMatchedUser(
    `query userProfile($username: String!) {
      matchedUser(username: $username) {
        username
        badges { id displayName icon }
      }
    }`,
    username
  );

  return (user.badges || []).map((badge) => ({
    id: badge.id,
    name: badge.displayName,
    icon: badge.icon,
  }));
};

const getAllLeetCodeData = async (req, res) => {
  try {
    const userId = req.user.id;
    if (!userId) return res.status(400).json({ message: "User ID is required" });

    const user = await User.findById(userId);
    const username = user?.platforms?.leetcode;
    if (typeof username !== "string" || !username.trim()) {
      return res.status(400).json({ message: "LeetCode username not linked" });
    }
    const handle = username.trim();
    const refresh = req.query.refresh === "true";

    const cached = await LeetCodeData.findOne({ userId });
    const isCacheValid =
      cached &&
      !refresh &&
      Date.now() - new Date(cached.lastUpdated).getTime() < CACHE_TTL;

    if (isCacheValid) {
      return res.status(200).json({
        username: cached.username,
        stats: cached.stats,
        submissionCalendar: cached.submissionCalendar,
        topicAnalysisStats: cached.topicAnalysisStats,
        awards: cached.awards,
        lastUpdated: cached.lastUpdated,
      });
    }

    const [stats, submissionCalendar, topicWiseDistribution, awards] =
      await Promise.all([
        fetchLeetCodeStats(handle),
        fetchSubmissionCalendar(handle),
        fetchLeetCodeTopics(handle),
        fetchLeetCodeAwards(handle),
      ]);

    // userId is unique in the LeetCodeData model; always upsert by userId.
    const profile = await LeetCodeData.findOneAndUpdate(
      { userId },
      {
        userId,
        username: handle,
        stats,
        submissionCalendar,
        topicAnalysisStats: { topicWiseDistribution },
        awards,
        lastUpdated: new Date(),
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({
      username: profile.username,
      stats: profile.stats,
      submissionCalendar: profile.submissionCalendar,
      topicAnalysisStats: profile.topicAnalysisStats,
      awards: profile.awards,
      lastUpdated: profile.lastUpdated,
    });
  } catch (error) {
    console.error("Error fetching LeetCode data:", error?.message);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export { getAllLeetCodeData };
