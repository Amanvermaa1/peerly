import User from "../Model/User.js";
import GitHubData from "../Model/GitHubData.js";
import LeetCodeData from "../Model/LeetCodeData.js";
import CodeforcesData from "../Model/CodeforcesData.js";
import Resume from "../Model/Resume.js";
import { getGeminiModel } from "../utils/gemini.js";

const generateAIResponse = async (req, res) => {
  try {
    const userId = req.user.id;
    const { question } = req.body || {};

    // Validate before doing any database work.
    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ message: "Question is required." });
    }

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ message: "User not found." });

    const [resumedata, githubDataEntry, leetcodeDataEntry, codeforcesDataEntry] =
      await Promise.all([
        Resume.findOne({ userId }),
        GitHubData.findOne({ userId }),
        LeetCodeData.findOne({ userId }),
        CodeforcesData.findOne({ userId }),
      ]);

    const combinedData = {
      github: githubDataEntry?.data || null,
      leetcode: leetcodeDataEntry
        ? {
            stats: leetcodeDataEntry.stats,
            submissionCalendar: leetcodeDataEntry.submissionCalendar,
            topicAnalysisStats: leetcodeDataEntry.topicAnalysisStats,
            awards: leetcodeDataEntry.awards,
          }
        : null,
      codeforces: codeforcesDataEntry?.data || null,
    };

    let aiResponse;
    try {
      aiResponse = await generateGeminiResponse(
        combinedData,
        resumedata,
        question.trim(),
        user.name
      );
    } catch (error) {
      console.error("Gemini API error:", error?.message);
      return res.status(502).json({ message: "AI service unavailable" });
    }

    return res.status(200).json({ aiResponse });
  } catch (error) {
    console.error("Error generating AI response:", error?.message);
    return res.status(500).json({ message: "Internal server error" });
  }
};

const generateGeminiResponse = async (data, resumedata, question, username) => {
  const model = getGeminiModel("gemini-2.5-flash", "GEMINI_API_KEY3");

  const prompt = `
You are an AI assistant analyzing a user's coding profile.
User's name: ${username}

Here is the user's stored coding data (do not mention it explicitly):
${JSON.stringify(data)}and
Here is the user's resume  data (do not mention it explicitly):
${JSON.stringify(resumedata)}

Answer this question in a maximum of 5 lines: "${question}"

Instructions:
- Address the user by name.
- Do NOT say "Based on the data".
- Do NOT say "according to your resume or other like this".
- If the question is unrelated, still give a relevant or general answer.
`;

  const result = await model.generateContent(prompt);
  const text = result.response.text();
  if (typeof text !== "string" || !text.trim()) {
    throw new Error("Empty response from Gemini");
  }
  return text.trim();
};

export { generateAIResponse };
