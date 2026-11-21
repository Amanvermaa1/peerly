import User from "../Model/User.js";
import Resume from "../Model/Resume.js";

const clamp = (value, max) => Math.min(Math.max(value, 0), max);

/**
 * GET /api/leaderboard
 * Ranked overview of students built from profile, resume and solved-question data.
 */
const handleGetLeaderboard = async (req, res) => {
  try {
    const [users, resumes] = await Promise.all([
      User.find({}).select("name profilePic platforms sheets").lean(),
      Resume.find({}).select("userId data createdAt").lean(),
    ]);

    const resumeMap = new Map(
      resumes.map((resume) => [resume.userId.toString(), resume])
    );

    const leaderboardUsers = users.map((user) => {
      const resume = resumeMap.get(user._id.toString());
      const data = resume?.data || {};

      const skills = Array.isArray(data.skills)
        ? data.skills
        : Object.values(data.skills || {})
            .flat()
            .filter(Boolean);
      const primarySkills = skills.slice(0, 6);
      const experienceCount = Array.isArray(data.experience)
        ? data.experience.length
        : 0;
      const projectCount = Array.isArray(data.projects) ? data.projects.length : 0;
      const summary = data.summary
        ? String(data.summary).slice(0, 120) +
          (String(data.summary).length > 120 ? "..." : "")
        : null;

      const connectedPlatforms = Object.values(user.platforms || {}).filter(
        (handle) => typeof handle === "string" && handle.trim()
      ).length;
      const solvedCount = (user.sheets || []).reduce(
        (sum, sheet) => sum + (sheet.solved_questions?.length || 0),
        0
      );

      const score = Math.round(
        clamp(
          (resume ? 15 : 0) +
            clamp(primarySkills.length * 3, 18) +
            clamp(experienceCount * 5, 15) +
            clamp(projectCount * 5, 15) +
            (summary ? 7 : 0) +
            connectedPlatforms * 5 +
            clamp(solvedCount, 20),
          100
        )
      );

      return {
        userId: user._id,
        name: user.name,
        profilePic: user.profilePic,
        platforms: user.platforms,
        hasResume: Boolean(resume),
        resumeCreatedAt: resume?.createdAt || null,
        summary,
        primarySkills,
        experienceCount,
        projectCount,
        solvedCount,
        category: primarySkills[0] || "Not Available",
        score,
      };
    });

    leaderboardUsers.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
    leaderboardUsers.forEach((user, index) => {
      user.rank = index + 1;
    });

    return res.status(200).json({
      totalUsers: leaderboardUsers.length,
      users: leaderboardUsers,
    });
  } catch (error) {
    console.error("Leaderboard fetch error:", error.message);
    return res.status(500).json({ error: "Failed to fetch leaderboard data" });
  }
};

export { handleGetLeaderboard };
