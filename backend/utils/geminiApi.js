import { getGeminiModel, parseGeminiJson } from "./gemini.js";

/**
 * Generate interview questions with Gemini.
 *
 * Throws on any failure so callers can return an appropriate error instead of
 * creating an interview with zero questions.
 */
export const generateQuestions = async (
  jobRole,
  jobDescription,
  experienceLevel
) => {
  const model = getGeminiModel("gemini-2.5-flash", "GEMINI_API_KEY4");

  const prompt = `Act as a senior ${jobRole}. Generate 7-15 technical and behavioral interview questions based on ${jobDescription} for a candidate with ${experienceLevel} level of experience.
Format the output strictly as a JSON object with a "questions" key containing an array of objects, where each object has a "question" and "answer" field.
Answers must be concise (one line each). Do not include any markdown formatting or additional text.`;

  const result = await model.generateContent(prompt);
  const parsed = parseGeminiJson(result.response.text());
  const questions = Array.isArray(parsed) ? parsed : parsed?.questions;

  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("No interview questions were generated");
  }

  const validQuestions = questions
    .filter(
      (q) =>
        q &&
        typeof q.question === "string" &&
        q.question.trim() &&
        typeof q.answer === "string" &&
        q.answer.trim()
    )
    .map((q) => ({ question: q.question.trim(), answer: q.answer.trim() }));

  if (validQuestions.length === 0) {
    throw new Error("Generated interview questions were malformed");
  }

  return validQuestions;
};
