import {
  getDocument,
  listDocuments,
  setDocument,
} from "../Services/Firestore.js";

const entrySheetId = (entry) =>
  String(entry?.sheet_id?._id || entry?.sheet_id || "");

const questionIdOf = (item) =>
  String(item?.question_id?._id || item?.question_id || item);

const sanitize = (user) => {
  const plain = { ...user };
  delete plain.password;
  delete plain.__v;
  return plain;
};

const handleMarkQuestionAsSolved = async (req, res) => {
  try {
    const { sheetId, questionId } = req.body;
    const uid = req.user.uid;

    if (!sheetId || !questionId) {
      return res.status(400).json({
        error: "User ID, Sheet ID, and Question ID are required",
      });
    }

    const user = await getDocument(`users/${uid}`);
    if (!user) return res.status(404).json({ error: "User not found" });

    const sheets = Array.isArray(user.sheets) ? [...user.sheets] : [];
    const sheetIndex = sheets.findIndex(
      (entry) => entrySheetId(entry) === sheetId
    );
    if (sheetIndex === -1) {
      return res.status(400).json({
        error: "You need to follow this sheet first",
      });
    }

    const solved = Array.isArray(sheets[sheetIndex].solved_questions)
      ? [...sheets[sheetIndex].solved_questions]
      : [];
    const existingIndex = solved.findIndex(
      (item) => questionIdOf(item) === questionId
    );

    let message;
    let isSolved;
    if (existingIndex !== -1) {
      solved.splice(existingIndex, 1);
      message = "Question marked as unsolved successfully";
      isSolved = false;
    } else {
      solved.push({ question_id: questionId });
      message = "Question marked as solved successfully";
      isSolved = true;
    }

    sheets[sheetIndex] = { ...sheets[sheetIndex], solved_questions: solved };
    const updated = await setDocument("users", uid, { sheets });

    return res.status(200).json({
      message,
      solved: isSolved,
      user: sanitize(updated),
    });
  } catch (error) {
    console.error("Error marking question status:", error);
    return res
      .status(500)
      .json({ error: "Server error. Please try again later." });
  }
};

const handleGetSolvedQuestionsByUser = async (req, res) => {
  try {
    const user = await getDocument(`users/${req.user.uid}`);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: "User not found",
      });
    }

    const notes = await listDocuments("notes", {
      where: [["ownerUid", "==", req.user.uid]],
    });
    const noteByQuestion = new Map(
      notes
        .map((note) => [String(note.question_id || note.questionId), note._id])
        .filter(([id]) => id)
    );

    const solvedQuestions = [];
    for (const progress of user.sheets || []) {
      for (const item of progress.solved_questions || []) {
        const question = await getDocument(`questions/${questionIdOf(item)}`);
        if (!question) continue;

        solvedQuestions.push({
          questionId: question._id,
          title: question.title,
          platform: question.platform,
          url: question.url,
          difficulty: question.difficulty,
          topicTags: question.topicTags,
          sheetId: entrySheetId(progress),
          note: noteByQuestion.get(question._id) || null,
        });
      }
    }

    return res.status(200).json({
      success: true,
      data: solvedQuestions,
    });
  } catch (error) {
    console.error("Error fetching solved questions:", error);
    return res.status(500).json({
      success: false,
      error: "Server error. Please try again later.",
    });
  }
};

export { handleMarkQuestionAsSolved, handleGetSolvedQuestionsByUser };
