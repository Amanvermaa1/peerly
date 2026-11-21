import axios from "axios";

const REQUEST_TIMEOUT = 10000;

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

    const response = await axios.get("https://www.openradar.live/api/github", {
      params: {
        tech: tech.trim(),
        status: status.trim(),
        perPage: clampedPerPage,
        page: clampedPage,
      },
      timeout: REQUEST_TIMEOUT,
    });

    return res.status(200).json(response.data);
  } catch (error) {
    console.error("Error fetching open-source issues:", error?.message);
    return res.status(500).json({ message: "Failed to fetch issues" });
  }
};
