/**
 * @deprecated Dead duplicate — the active implementation lives in
 * `Controller/LeetcodeController.js`. Kept only for backwards-compatible imports.
 */
import axios from "axios";

const LEETCODE_URL = "https://leetcode.com/graphql";
const REQUEST_TIMEOUT = 10000;
const HEADERS = {
  "Content-Type": "application/json",
  Referer: "https://leetcode.com",
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36",
};

const leetcodeRequest = async (query, username) => {
  const response = await axios.post(
    LEETCODE_URL,
    { query, variables: { username } },
    { headers: HEADERS, timeout: REQUEST_TIMEOUT }
  );
  if (!response.data?.data?.matchedUser) throw new Error("User not found");
  return response.data.data.matchedUser;
};

const fetchLeetCodeStats = (username) =>
  leetcodeRequest(
    `query userProfile($username: String!) {
      matchedUser(username: $username) {
        username
        submitStatsGlobal { acSubmissionNum { difficulty count } }
      }
    }`,
    username
  ).then((user) => user.submitStatsGlobal?.acSubmissionNum || []);

const fetchLeetCodeTopics = (username) =>
  leetcodeRequest(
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
  ).then((user) => {
    const { advanced, intermediate, fundamental } = user.tagProblemCounts || {};
    return [...(advanced || []), ...(intermediate || []), ...(fundamental || [])].reduce(
      (acc, topic) => {
        acc[topic.tagName] = (acc[topic.tagName] || 0) + topic.problemsSolved;
        return acc;
      },
      {}
    );
  });

const fetchLeetCodeAwards = (username) =>
  leetcodeRequest(
    `query userProfile($username: String!) {
      matchedUser(username: $username) {
        username
        badges { id displayName icon }
      }
    }`,
    username
  ).then((user) =>
    (user.badges || []).map((badge) => ({
      id: badge.id,
      name: badge.displayName,
      icon: badge.icon,
    }))
  );

const getLeetCodeStatsTopicsAwards = async (username) => {
  // No `res` object exists in this helper: return an error object instead.
  if (typeof username !== "string" || !username.trim()) {
    return { error: "Username is required" };
  }

  try {
    const handle = username.trim();
    const [stats, topicWiseDistribution, awards] = await Promise.all([
      fetchLeetCodeStats(handle),
      fetchLeetCodeTopics(handle),
      fetchLeetCodeAwards(handle),
    ]);

    return {
      stats,
      topicAnalysisStats: { topicWiseDistribution },
      awards,
    };
  } catch (error) {
    console.error("Error fetching LeetCode data:", error?.message);
    return { error: "Internal Server Error" };
  }
};

export { getLeetCodeStatsTopicsAwards };
