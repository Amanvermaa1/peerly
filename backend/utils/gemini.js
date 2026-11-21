import { GoogleGenerativeAI } from "@google/generative-ai";
import { jsonrepair } from "jsonrepair";
import dotenv from "dotenv";

dotenv.config();

/**
 * Central Gemini configuration.
 *
 * Historically the project referenced GEMINI_API_KEY, GEMINI_API_KEY1,
 * GEMINI_API_KEY2, GEMINI_API_KEY3 and GEMINI_API_KEY4 in different places.
 * All of those now fall back to the single GEMINI_API_KEY in backend/.env.
 */
const PLACEHOLDERS = /^(your_|placeholder|changeme|replace|xxx)/i;

export function getGeminiKey(...additionalNames) {
  const names = ["GEMINI_API_KEY", ...additionalNames.filter(Boolean)];
  for (const name of names) {
    const value = process.env[name];
    if (value && !PLACEHOLDERS.test(value.trim())) return value.trim();
  }
  return null;
}

export function hasGeminiConfig(...additionalNames) {
  return Boolean(getGeminiKey(...additionalNames));
}

export function getGeminiModel(modelName, ...additionalNames) {
  const key = getGeminiKey(...additionalNames);
  if (!key) {
    throw new Error(
      "Gemini is not configured. Set GEMINI_API_KEY in backend/.env."
    );
  }
  const genAI = new GoogleGenerativeAI(key);
  return genAI.getGenerativeModel({
    model: modelName || process.env.GEMINI_MODEL || "gemini-2.5-flash",
  });
}

/** Remove markdown fences and surrounding prose from a model response. */
export function cleanJsonText(text = "") {
  let cleaned = String(text).trim();
  cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
  const firstBrace = cleaned.search(/[[{]/);
  const lastBrace = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
  if (firstBrace > 0 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned.trim();
}

/** Parse JSON returned by Gemini, repairing minor formatting issues if needed. */
export function parseGeminiJson(text) {
  const cleaned = cleanJsonText(text);
  try {
    return JSON.parse(cleaned);
  } catch (error) {
    return JSON.parse(jsonrepair(cleaned));
  }
}

export async function generateJson(model, prompt) {
  const result = await model.generateContent(prompt);
  return parseGeminiJson(result.response.text());
}
