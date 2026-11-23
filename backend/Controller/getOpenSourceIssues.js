import axios from "axios";

const REQUEST_TIMEOUT = 10000;
const GITHUB_SEARCH_URL = "https://api.github.com/search/issues";

const LANGUAGE_ALIASES = {
  cpp: "C++",
  csharp: "C#",
  js: "JavaScript",
  ts: "TypeScript",
};

const languageFor = (value) => LANGUAGE_ALIASES[value.toLowerCase()] || value;

export const getOpenSourceIssues = async (req, res) => {
  try {
    const {
      tech = "javascript",
      status = "open",
      perPage = 10,
      page = 1,
    } = req.query || {};

    if (typeof tech !== "string" || !tech.trim()) {
      return res.status(400).json({ message: "Invalid tech parameter" });
    }
    if (typeof status !== "string" || !status.trim()) {
      return res.status(400).json({ message: "Invalid status parameter" });
    }

    const perPageNumber = Number(perPage);
    const pageNumber = Number(page);
    if (!Number.isFinite(perPageNumber) || !Number.isFinite(pageNumber)) {
      return res.status(400).json({ message: "perPage and page must be numbers" });
    }

    const clampedPerPage = Math.min(50, Math.max(1, Math.floor(perPageNumber)));
    const clampedPage = Math.max(1, Math.floor(pageNumber));
    const state = status.trim().toLowerCase() === "closed" ? "closed" : "open";
    const language = languageFor(tech.trim());
    const query = `is:issue is:${state} label:"good first issue" language:${language}`;

    const response = await axios.get(GITHUB_SEARCH_URL, {
      params: {
        q: query,
        sort: "created",
        order: "desc",
        per_page: clampedPerPage,
        page: clampedPage,
      },
      headers: {
        Accept: "application/vnd.github+json",
        "User-Agent": "peerly",
      },
      timeout: REQUEST_TIMEOUT,
    });

    return res.status(200).json({
      items: response.data?.items || [],
      total_count: response.data?.total_count || 0,
    });
  } catch (error) {
    console.error("Error fetching open-source issues:", error?.message);
    return res.status(200).json({ items: [], total_count: 0 });
  }
};
