import { getGeminiModel, parseGeminiJson } from "./gemini.js";

const FAILURE_FEEDBACK = "AI feedback could not be generated.";

/** Compare the correct answer with the user's answer and score it out of 10. */
export const generateAIAnalysis = async (question, aiAnswer, userAnswer) => {
  try {
    const model = getGeminiModel("gemini-2.5-flash", "GEMINI_API_KEY1");

    const prompt = `You are evaluating an interview answer.
Question: "${question}"
Correct answer: "${aiAnswer}"
User's answer: "${userAnswer}"

Compare the user's answer with the correct answer.
Provide structured feedback in 2-3 sentences and a score out of 10.
Response format: { "feedback": "...", "score": "..." }
Return JSON only. Do not include markdown or additional text.`;

    const result = await model.generateContent(prompt);
    const parsed = parseGeminiJson(result.response.text());

    let score = parsed?.score;
    if (typeof score === "string") {
      const match = score.match(/-?\d+(?:\.\d+)?/);
      score = match ? parseFloat(match[0]) : 0;
    }
    score = Number(score);
    if (!Number.isFinite(score)) score = 0;
    score = Math.min(10, Math.max(0, score));

    const feedback =
      typeof parsed?.feedback === "string" && parsed.feedback.trim()
        ? parsed.feedback.trim()
        : FAILURE_FEEDBACK;

    return {
      feedback,
      score,
      ...(feedback === FAILURE_FEEDBACK ? { aiError: true } : {}),
    };
  } catch (error) {
    console.error("Error generating AI feedback:", error?.message);
    return { feedback: FAILURE_FEEDBACK, score: 0, aiError: true };
  }
};
