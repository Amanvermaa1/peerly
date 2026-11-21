import pdfjsLib from "pdfjs-dist/legacy/build/pdf.js";
import Resume from "../Model/Resume.js";
import { getGeminiModel, parseGeminiJson } from "../utils/gemini.js";

/**
 * pdfjs worker must be disabled in Node.js environments.
 */
pdfjsLib.GlobalWorkerOptions.workerSrc = null;

const isPdfBuffer = (buffer) =>
  Buffer.isBuffer(buffer) &&
  buffer.length >= 5 &&
  buffer.subarray(0, 5).toString("ascii") === "%PDF-";

const asText = (value) => {
  if (typeof value === "string") return value.trim();
  return value === undefined || value === null ? "" : String(value);
};

const asArray = (value) => {
  if (Array.isArray(value)) return value.filter((item) => item !== undefined && item !== null);
  return value === undefined || value === null ? [] : [value];
};

/** 📄 Extract raw text from an uploaded PDF buffer. */
const extractTextFromPDF = async (buffer) => {
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;

  let fullText = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    fullText += content.items.map((item) => item.str).join(" ") + "\n\n";
  }

  return fullText.trim();
};

/** 🧠 Parse the resume into structured JSON and upsert it. Throws on failure. */
const handleStoreResumedata = async (userId, resumeText) => {
  const model = getGeminiModel(undefined, "GEMINI_API_KEY");

  const prompt = `
You are a resume parser. Extract all available information in structured JSON.

Include:
- name
- email
- phone
- location
- summary
- skills
- experience
- education
- certifications
- projects
- any other sections found

Return ONLY valid JSON. No markdown.

Resume Text:
${resumeText}
`;

  const result = await model.generateContent(prompt);
  const parsed = parseGeminiJson(result.response.text());

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Invalid structured resume data returned by AI");
  }

  await Resume.findOneAndUpdate(
    { userId },
    { data: parsed, createdAt: new Date() },
    { new: true, upsert: true }
  );

  return true;
};

/** 🤖 ATS-style analysis against a job category. Throws on failure. */
const analyzeResumeAgainstCategory = async (resumeText, category) => {
  const model = getGeminiModel(undefined, "GEMINI_API_KEY2");

  const prompt = `
You are an expert ATS resume evaluator.

Return JSON ONLY:
{
  "matchPercentage": 0-100,
  "missingKeywords": [],
  "strengths": [],
  "suggestions": [],
  "summary": "short paragraph"
}

Job Role:
${category}

Resume Text:
${resumeText}
`;

  const result = await model.generateContent(prompt);
  const parsed = parseGeminiJson(result.response.text());

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Invalid ATS analysis returned by AI");
  }

  const match = Number(parsed.matchPercentage);
  const matchPercentage = Number.isFinite(match)
    ? Math.min(100, Math.max(0, Math.round(match * 100) / 100))
    : 0;

  return {
    matchPercentage,
    missingKeywords: asArray(parsed.missingKeywords),
    strengths: asArray(parsed.strengths),
    suggestions: asArray(parsed.suggestions),
    summary: asText(parsed.summary),
  };
};

/** 📤 Express controller. ONLY place where res.status / res.json is allowed. */
const handleanalyzepdf = async (req, res) => {
  try {
    if (!req.file?.buffer) {
      return res.status(400).json({
        success: false,
        message: "No PDF file uploaded",
      });
    }

    if (!isPdfBuffer(req.file.buffer)) {
      return res.status(400).json({
        success: false,
        message: "Uploaded file must be a PDF",
      });
    }

    if (typeof req.body?.category !== "string" || !req.body.category.trim()) {
      return res.status(400).json({
        success: false,
        message: "Job category is required",
      });
    }

    const userId = req.user.id;

    let resumeText;
    try {
      resumeText = await extractTextFromPDF(req.file.buffer);
    } catch (error) {
      console.error("PDF text extraction failed:", error?.message);
      return res.status(400).json({
        success: false,
        message: "Could not read the uploaded PDF",
      });
    }

    if (!resumeText) {
      return res.status(400).json({
        success: false,
        message: "Could not read the uploaded PDF",
      });
    }

    // Stage 1: parse + persist. Never attempt ATS on unparsed data.
    try {
      await handleStoreResumedata(userId, resumeText);
    } catch (error) {
      console.error("Resume parsing failed:", error?.message);
      return res.status(502).json({
        success: false,
        message: "Could not parse resume",
      });
    }

    // Stage 2: ATS analysis.
    let evaluation;
    try {
      evaluation = await analyzeResumeAgainstCategory(
        resumeText,
        req.body.category.trim()
      );
    } catch (error) {
      console.error("ATS analysis failed:", error?.message);
      return res.status(502).json({
        success: false,
        message: "AI service unavailable",
      });
    }

    return res.status(200).json(evaluation);
  } catch (error) {
    console.error("Resume analysis controller error:", error?.message);
    return res.status(500).json({
      success: false,
      message: "Failed to analyze resume",
    });
  }
};

export { handleanalyzepdf };
