import { randomUUID } from "node:crypto";
import {
  createDocument,
  deleteDocument,
  getOwnedDocument,
  listDocuments,
  updateDocument,
} from "../Services/Firestore.js";
import { generateAIAnalysis } from "../utils/feedbackGenerator.js";
import { generateQuestions } from "../utils/geminiApi.js";
import { getInterviewId, isOwnedInterview } from "../utils/Validation.js";

const COLLECTION = "interviews";

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const findOwnedInterview = async (interviewId, ownerUid) => {
  if (!interviewId || !ownerUid) return null;
  const interview = await getOwnedDocument(COLLECTION, interviewId, ownerUid);
  return isOwnedInterview(interview, ownerUid) ? interview : null;
};

const round2 = (value) => Math.round(value * 100) / 100;

// 🔹 Create an Interview & Store AI-Generated Questions
export const createInterview = async (req, res) => {
  try {
    const { jobRole, jobDescription, experienceLevel } = req.body || {};

    if (
      !isNonEmptyString(jobRole) ||
      !isNonEmptyString(jobDescription) ||
      !isNonEmptyString(experienceLevel)
    ) {
      return res.status(400).json({
        message: "jobRole, jobDescription and experienceLevel are required",
      });
    }

    let questions;
    try {
      questions = await generateQuestions(
        jobRole.trim(),
        jobDescription.trim(),
        experienceLevel.trim()
      );
    } catch (error) {
      console.error("Interview question generation failed:", error?.message);
      return res.status(502).json({ message: "AI service unavailable" });
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(502).json({ message: "AI service unavailable" });
    }

    const formattedQuestions = questions.map((q) => ({
      _id: randomUUID(),
      questionText: q.question,
      aiAnswer: q.answer,
      userAnswer: null,
      aiFeedback: null,
      score: 0,
    }));

    const newInterview = await createDocument(COLLECTION, {
      ownerUid: req.user.uid,
      userId: req.user.uid,
      jobRole: jobRole.trim(),
      jobDescription: jobDescription.trim(),
      experienceLevel: experienceLevel.trim(),
      eyecontact: 0,
      confidence: 0,
      posture: 0,
      questions: formattedQuestions,
      finalScore: 0,
    });

    return res.status(201).json({
      message: "Interview created successfully",
      interviewId: newInterview._id,
      newInterview,
    });
  } catch (error) {
    console.error("Error creating interview:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getInterviewById = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const interview = await findOwnedInterview(interviewId, req.user.uid);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    // aiAnswer is intentionally kept: it is needed on the completed score page.
    return res.status(200).json(interview);
  } catch (error) {
    console.error("Error fetching interview:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const storeUserAnswer = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const { questionId, userAnswer } = req.body || {};

    if (!isNonEmptyString(questionId) || !isNonEmptyString(userAnswer)) {
      return res.status(400).json({
        message: "questionId and userAnswer are required",
      });
    }

    const interview = await findOwnedInterview(interviewId, req.user.uid);
    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    const question = interview.questions.find(
      (q) => q._id && q._id === questionId.trim()
    );
    if (!question) {
      return res.status(404).json({ message: "Question not found" });
    }

    question.userAnswer = userAnswer.trim();

    const analysis = await generateAIAnalysis(
      question.questionText,
      question.aiAnswer,
      question.userAnswer
    );

    const aiError = Boolean(analysis.aiError);
    const score = aiError ? 0 : Number(analysis.score) || 0;

    question.aiFeedback = analysis.feedback;
    question.score = score;

    const answeredQuestions = interview.questions.filter((q) =>
      isNonEmptyString(q.userAnswer)
    );
    const totalScore = answeredQuestions.reduce(
      (sum, q) => sum + (Number(q.score) || 0),
      0
    );
    const finalScore = answeredQuestions.length
      ? round2(totalScore / answeredQuestions.length)
      : 0;

    await updateDocument(COLLECTION, interviewId, {
      questions: interview.questions,
      finalScore,
    });

    return res.status(200).json({
      message: "Answer saved successfully",
      feedback: question.aiFeedback,
      score,
      finalScore,
      aiError,
    });
  } catch (error) {
    console.error("Error storing user answer:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const handleStoreConfidence = async (req, res) => {
  try {
    const interviewId = req.body?.interviewId || req.params.interviewId;
    const { confidence, eyecontact, posture } = req.body || {};

    const parseMetric = (value) => {
      if (value === undefined || value === null || value === "") return undefined;
      const number = Number(value);
      if (!Number.isFinite(number) || number < 0 || number > 100) return null;
      return round2(number);
    };

    const parsedConfidence = parseMetric(confidence);
    const parsedEyeContact = parseMetric(eyecontact);
    const parsedPosture = parseMetric(posture);

    if (
      parsedConfidence === null ||
      parsedEyeContact === null ||
      parsedPosture === null ||
      (parsedConfidence === undefined &&
        parsedEyeContact === undefined &&
        parsedPosture === undefined)
    ) {
      return res.status(400).json({
        message: "confidence, eyecontact and posture must be numbers between 0 and 100",
      });
    }

    const interview = await findOwnedInterview(interviewId, req.user.uid);
    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    const updates = {};
    if (parsedConfidence !== undefined) updates.confidence = parsedConfidence;
    if (parsedEyeContact !== undefined) updates.eyecontact = parsedEyeContact;
    if (parsedPosture !== undefined) updates.posture = parsedPosture;

    const updated = await updateDocument(COLLECTION, interviewId, updates);

    return res.status(200).json({
      message: "Metrics updated successfully",
      interview: updated,
    });
  } catch (error) {
    console.error("Error storing interview metrics:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getUserInterviews = async (req, res) => {
  try {
    const ownerUid = req.user.uid;
    if (!ownerUid) {
      return res.status(400).json({ message: "User ID is required!" });
    }

    const interviews = await listDocuments(COLLECTION, {
      where: [["ownerUid", "==", ownerUid]],
      orderBy: [["createdAt", "desc"]],
    });
    return res.status(200).json(interviews);
  } catch (error) {
    console.error("Error fetching user interviews:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const deleteInterviewById = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const interview = await findOwnedInterview(interviewId, req.user.uid);

    if (!interview) {
      return res
        .status(404)
        .json({ message: "Interview not found or unauthorized" });
    }

    await deleteDocument(COLLECTION, interviewId);
    return res.status(200).json({ message: "Interview deleted successfully" });
  } catch (error) {
    console.error("Error deleting interview:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/** Reset all answers, feedback, scores and metrics for an owned interview. */
export const resetInterview = async (req, res) => {
  try {
    const interviewId = getInterviewId(req);
    const interview = await findOwnedInterview(interviewId, req.user.uid);

    if (!interview) {
      return res.status(404).json({ message: "Interview not found" });
    }

    const questions = interview.questions.map((question) => ({
      ...question,
      userAnswer: null,
      aiFeedback: null,
      score: 0,
    }));

    const updated = await updateDocument(COLLECTION, interviewId, {
      questions,
      finalScore: 0,
      confidence: 0,
      eyecontact: 0,
      posture: 0,
    });

    return res.status(200).json({
      message: "Interview reset successfully",
      interview: updated,
    });
  } catch (error) {
    console.error("Error resetting interview:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
