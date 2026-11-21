import {
  createDocument,
  deleteDocument,
  getDocument,
  listDocuments,
  setDocument,
} from "../Services/Firestore.js";

const NOTES = "notes";
const validId = (value) => typeof value === "string" && value.length > 0 && !value.includes("/");

const formatNoteResponse = async (note) => {
  const result = {
    noteId: note._id,
    type: note.type,
    content: note.content,
  };

  if (note.type === "question") {
    const questionId = note.questionId || note.question_id;
    if (questionId) {
      const title =
        note.questionTitle ||
        (await getDocument(`questions/${questionId}`))?.title ||
        "";
      result.question = { id: questionId, title };
    }
  }

  if (note.type === "general") result.noteName = note.noteName;
  return result;
};

const createNote = async (req, res) => {
  try {
    const ownerUid = req.user.uid;
    const { type, content, question_id, noteName } = req.body;

    if (!type || !content) {
      return res.status(400).json({
        success: false,
        message: "Type and content are required",
      });
    }

    if (type === "question" && !question_id) {
      return res.status(400).json({
        success: false,
        message: "question_id is required for question notes",
      });
    }

    if (type === "general" && !noteName) {
      return res.status(400).json({
        success: false,
        message: "noteName is required for general notes",
      });
    }

    const note = await createDocument(NOTES, {
      ownerUid,
      type,
      content,
      ...(type === "question" ? { questionId: String(question_id) } : {}),
      ...(type === "general" ? { noteName } : {}),
    });

    return res.status(201).json({
      success: true,
      message: "Note created successfully",
      note: await formatNoteResponse(note),
    });
  } catch (error) {
    console.error("Error creating note:", error);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
  }
};

const handleUpdateNotes = async (req, res) => {
  try {
    const { noteId, content, noteName } = req.body;

    if (!noteId || !content) {
      return res.status(400).json({
        success: false,
        message: "noteId and content are required",
      });
    }

    const note = await getDocument(`${NOTES}/${noteId}`);
    if (!note) {
      return res.status(404).json({ success: false, message: "Note not found" });
    }
    if (note.ownerUid !== req.user.uid) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    const updated = await setDocument(NOTES, noteId, {
      content,
      ...(note.type === "general" && noteName ? { noteName } : {}),
    });

    return res.status(200).json({
      success: true,
      message: "Note updated successfully",
      note: await formatNoteResponse(updated),
    });
  } catch (error) {
    console.error("Error updating note:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const getUserNotes = async (req, res) => {
  try {
    const notes = (await listDocuments(NOTES, {
      where: [["ownerUid", "==", req.user.uid]],
    })).filter((note) => note.type === "general");

    return res.status(200).json({
      success: true,
      notes: await Promise.all(notes.map(formatNoteResponse)),
      message: notes.length
        ? "General notes fetched successfully"
        : "No general notes found",
    });
  } catch (error) {
    console.error("Error fetching general notes:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const getUserQuestionNotes = async (req, res) => {
  try {
    const notes = (await listDocuments(NOTES, {
      where: [["ownerUid", "==", req.user.uid]],
    })).filter((note) => note.type === "question");

    return res.status(200).json({
      success: true,
      notes: await Promise.all(notes.map(formatNoteResponse)),
      message: notes.length
        ? "Question notes fetched successfully"
        : "No question notes found",
    });
  } catch (error) {
    console.error("Error fetching question notes:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const handleGetNoteById = async (req, res) => {
  try {
    const { noteId } = req.params;
    if (!validId(noteId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid note ID format",
      });
    }

    const note = await getDocument(`${NOTES}/${noteId}`);
    if (!note) {
      return res.status(404).json({ success: false, message: "Note not found" });
    }
    if (note.ownerUid !== req.user.uid) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    return res.status(200).json({
      success: true,
      message: "Note fetched successfully",
      note: await formatNoteResponse(note),
    });
  } catch (error) {
    console.error("Error fetching note:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

const handleDeleteNote = async (req, res) => {
  try {
    const { noteId } = req.params;
    if (!validId(noteId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid note ID format",
      });
    }

    const note = await getDocument(`${NOTES}/${noteId}`);
    if (!note) {
      return res.status(404).json({ success: false, message: "Note not found" });
    }
    if (note.ownerUid !== req.user.uid) {
      return res.status(403).json({ success: false, message: "Unauthorized" });
    }

    await deleteDocument(NOTES, noteId);
    return res.status(200).json({
      success: true,
      message: "Note deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting note:", error);
    return res.status(500).json({ success: false, message: "Server error" });
  }
};

export {
  createNote,
  handleUpdateNotes,
  handleGetNoteById,
  getUserNotes,
  getUserQuestionNotes,
  handleDeleteNote,
};
