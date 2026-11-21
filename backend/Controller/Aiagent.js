import { getDocument, listDocuments } from "../Services/Firestore.js";
import { getGeminiModel } from "../utils/gemini.js";

const short = (value, max = 120) =>
  typeof value === "string" ? value.trim().slice(0, max) : "";

const generateAIResponse = async (req, res) => {
  try {
    const ownerUid = req.user.uid;
    const { question } = req.body || {};

    // Validate before doing any database work.
    if (typeof question !== "string" || !question.trim()) {
      return res.status(400).json({ message: "Question is required." });
    }

    const base = `platformData/${ownerUid}`;
    const [resumeDoc, githubData, leetcodeData, codeforcesData, events, projects] =
      await Promise.all([
        getDocument(`resumes/${ownerUid}`),
        getDocument(`${base}/github`),
        getDocument(`${base}/leetcode`),
        getDocument(`${base}/codeforces`),
        listDocuments("events", {
          where: [["startAt", ">=", new Date()]],
          orderBy: [["startAt", "asc"]],
          max: 5,
        }),
        listDocuments("projects", {
          where: [["ownerUid", "==", ownerUid]],
          orderBy: [["createdAt", "desc"]],
          max: 5,
        }),
      ]);

    const combinedData = {
      github: githubData?.data || null,
      leetcode: leetcodeData
        ? {
            stats: leetcodeData.stats,
            submissionCalendar: leetcodeData.submissionCalendar,
            topicAnalysisStats: leetcodeData.topicAnalysisStats,
            awards: leetcodeData.awards,
          }
        : null,
      codeforces: codeforcesData?.data || null,
      upcomingEvents: events.map((event) => ({
        title: short(event.title),
        startAt: event.startAt,
        registrationDeadline: event.registrationDeadline,
      })),
      projects: projects.map((project) => ({
        title: short(project.title),
        description: short(project.description, 160),
        averageRating: project.averageRating || 0,
        feedbackCount: project.feedbackCount || 0,
      })),
    };

    let aiResponse;
    try {
      aiResponse = await generateGeminiResponse(
        combinedData,
        resumeDoc?.data || null,
        question.trim(),
        req.user.name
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
- Use upcomingEvents to answer deadline questions; name the event and its date.
- Use projects to give concrete feedback advice when asked about projects.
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
