/**
 * @deprecated Dead duplicate — the active implementation lives in
 * `Controller/GithubController.js`. Kept only for backwards-compatible imports.
 */
import axios from "axios";
import { GraphQLClient } from "graphql-request";

const GITHUB_API_URL = "https://api.github.com";
const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";
const REQUEST_TIMEOUT = 10000;

const headers = {
  Accept: "application/vnd.github+json",
  "User-Agent": "Peerly",
  ...(process.env.GITHUB_TOKEN
    ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` }
    : {}),
};

const getGitHubLanguagesAndStats = async (username) => {
  if (typeof username !== "string" || !username.trim()) {
    return { error: "Username is required" };
  }
  const login = username.trim();

  try {
    const client = new GraphQLClient(GITHUB_GRAPHQL_URL, { headers });
    const query = `
      query GitHubStats($login: String!) {
        user(login: $login) {
          contributionsCollection {
            totalCommitContributions
          }
        }
      }
    `;

    const [repos, prData, issuesData, starsData, graphqlData] = await Promise.all([
      axios.get(`${GITHUB_API_URL}/users/${encodeURIComponent(login)}/repos?per_page=100`, {
        headers,
        timeout: REQUEST_TIMEOUT,
      }),
      axios.get(`${GITHUB_API_URL}/search/issues`, {
        headers,
        timeout: REQUEST_TIMEOUT,
        params: { q: `author:${login} is:pr` },
      }),
      axios.get(`${GITHUB_API_URL}/search/issues`, {
        headers,
        timeout: REQUEST_TIMEOUT,
        params: { q: `author:${login} is:issue` },
      }),
      axios.get(`${GITHUB_API_URL}/users/${encodeURIComponent(login)}/starred`, {
        headers,
        timeout: REQUEST_TIMEOUT,
      }),
      client.request(query, { login }),
    ]);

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

    return {
      languages: languageStats,
      stats: {
        stars: Array.isArray(starsData.data) ? starsData.data.length : 0,
        commits: graphqlData?.user?.contributionsCollection?.totalCommitContributions || 0,
        pullRequests: prData.data?.total_count || 0,
        issues: issuesData.data?.total_count || 0,
      },
    };
  } catch (error) {
    console.error("GitHub data lookup failed:", error?.message);
    return { error: "data not found" };
  }
};

export { getGitHubLanguagesAndStats };
