import axios from "axios";
import { GraphQLClient } from "graphql-request";
import User from "../Model/User.js";
import GitHubData from "../Model/GitHubData.js";

const GITHUB_API_URL = "https://api.github.com";
const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";
const TOKEN = process.env.GITHUB_TOKEN;
const REQUEST_TIMEOUT = 10000;
const CACHE_TTL = 6 * 60 * 60 * 1000;

const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "Peerly",
  ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
};

const PROFILE_QUERY = `
  query GitHubProfile($login: String!) {
    user(login: $login) {
      login
      name
      avatarUrl
      bio
      followers { totalCount }
      following { totalCount }
      contributionsCollection {
        totalCommitContributions
        contributionCalendar {
          weeks {
            contributionDays {
              date
              contributionCount
            }
          }
        }
      }
      repositories(first: 100, isFork: false) {
        nodes {
          name
          isFork
          stargazers { totalCount }
          defaultBranchRef {
            target {
              ... on Commit {
                history {
                  totalCount
                }
              }
            }
          }
        }
      }
    }
  }
`;

const getGitHubUserData = async (req, res) => {
  try {
    const userId = req.user.id;
    const refresh = req.query.refresh === "true";

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found" });

    const username = user.platforms?.github;
    if (!username) {
      return res.status(400).json({ message: "GitHub username not linked" });
    }

    // ⏱️ 6-hour cache keyed by userId; refresh bypasses it.
    const existingData = await GitHubData.findOne({ userId });
    const isDataValid =
      existingData &&
      !refresh &&
      Date.now() - new Date(existingData.lastUpdated).getTime() < CACHE_TTL;

    if (isDataValid) {
      return res.status(200).json(existingData.data);
    }

    if (!TOKEN) {
      return res.status(502).json({ message: "GitHub service is not configured" });
    }

    const graphQLClient = new GraphQLClient(GITHUB_GRAPHQL_URL, { headers });

    const [repos, prData, issuesData, starsData, graphqlData] = await Promise.all([
      axios.get(`${GITHUB_API_URL}/users/${encodeURIComponent(username)}/repos?per_page=100`, {
        headers,
        timeout: REQUEST_TIMEOUT,
      }),
      axios.get(`${GITHUB_API_URL}/search/issues`, {
        headers,
        timeout: REQUEST_TIMEOUT,
        params: { q: `author:${username} is:pr` },
      }),
      axios.get(`${GITHUB_API_URL}/search/issues`, {
        headers,
        timeout: REQUEST_TIMEOUT,
        params: { q: `author:${username} is:issue` },
      }),
      axios.get(`${GITHUB_API_URL}/users/${encodeURIComponent(username)}/starred`, {
        headers,
        timeout: REQUEST_TIMEOUT,
      }),
      graphQLClient.request(PROFILE_QUERY, { login: username }),
    ]);

    const profile = graphqlData?.user;
    if (!profile) {
      return res.status(404).json({ message: "GitHub user not found" });
    }

    const languages = {};
    let totalSize = 0;
    (repos.data || []).forEach((repo) => {
      if (repo.language) {
        const size = repo.size || 0;
        totalSize += size;
        languages[repo.language] = (languages[repo.language] || 0) + size;
      }
    });

    const languageStats = Object.entries(languages).map(([lang, size]) => ({
      language: lang,
      percentage: totalSize > 0 ? ((size / totalSize) * 100).toFixed(2) : "0.00",
    }));

    const heatmap = (
      profile.contributionsCollection?.contributionCalendar?.weeks || []
    ).flatMap((week) => week.contributionDays || []);
    const activeDays = heatmap.filter((day) => day.contributionCount > 0).length;
    const totalCommits =
      profile.contributionsCollection?.totalCommitContributions || 0;
    const starredReposCount = Array.isArray(starsData.data)
      ? starsData.data.length
      : 0;
    const starsReceived = (profile.repositories?.nodes || []).reduce(
      (sum, repo) => sum + (repo.stargazers?.totalCount || 0),
      0
    );

    const githubData = {
      username: profile.login || username,
      profile: {
        name: profile.name || "",
        avatarUrl: profile.avatarUrl || "",
        bio: profile.bio || "",
        followers: profile.followers?.totalCount || 0,
        following: profile.following?.totalCount || 0,
      },
      languages: languageStats,
      stats: {
        // Stars received across the user's own repositories (GraphQL).
        stars: starsReceived,
        // Kept for reference: repositories the user has starred (REST).
        starredReposCount,
        commits: totalCommits,
        pullRequests: prData.data?.total_count || 0,
        issues: issuesData.data?.total_count || 0,
      },
      totalContributions: totalCommits,
      activeDays,
      heatmap,
    };

    await GitHubData.findOneAndUpdate(
      { userId },
      { data: githubData, lastUpdated: new Date() },
      { upsert: true, new: true }
    );

    return res.status(200).json(githubData);
  } catch (error) {
    console.error("GitHub Data Fetch Error:", error?.message);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export { getGitHubUserData };
