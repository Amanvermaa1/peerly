import { useState, useEffect, useMemo } from "react";
import { Search, FileText } from "lucide-react";
import { Input } from "../ui/input";
import { Card } from "../ui/card";
import { Editor } from "@tinymce/tinymce-react";
import axios from "axios";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { FiTrash2 } from "react-icons/fi";
import { Button } from "../ui/button";

const TINYMCE_API_KEY = import.meta.env.VITE_TINYMCE_API_KEY;

export default function Notes() {
    // Saved note types are "general" and "question" — keep tab values identical.
    const [activeTab, setActiveTab] = useState("general");
    const [search, setSearch] = useState("");
    const [noteContent, setNoteContent] = useState("");
    const [noteName, setNoteName] = useState("");
    const [generalNotes, setGeneralNotes] = useState([]);
    const [questionNotes, setQuestionNotes] = useState([]);
    const [selectedNoteId, setSelectedNoteId] = useState(null);
    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [noteType, setNoteType] = useState("general");
    const [questionId, setQuestionId] = useState(null);

    useEffect(() => {
        if (activeTab === "general") fetchGeneralNotes();
        else fetchQuestionNotes();
    }, [activeTab]);

    const fetchGeneralNotes = async () => {
        try {
            const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/notes/general`);
            setGeneralNotes(Array.isArray(response.data?.notes) ? response.data.notes : []);
        } catch (error) {
            console.error("Error fetching general notes:", error);
            setGeneralNotes([]);
        }
    };

    const fetchQuestionNotes = async () => {
        try {
            const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/notes/question`);
            // Drop orphaned notes whose question was deleted (populate returns null).
            const notes = Array.isArray(response.data?.notes) ? response.data.notes : [];
            setQuestionNotes(notes.filter((note) => note && note.question));
        } catch (error) {
            console.error("Error fetching question notes:", error);
            setQuestionNotes([]);
        }
    };

    const visibleNotes = useMemo(() => {
        const notes = activeTab === "general" ? generalNotes : questionNotes;
        const query = search.trim().toLowerCase();
        if (!query) return notes;
        return notes.filter((note) => {
            const label = activeTab === "general"
                ? note.noteName || "Untitled"
                : note.question?.title || "";
            const content = note.content || "";
            return [label, content].some((value) =>
                typeof value === "string" && value.toLowerCase().includes(query)
            );
        });
    }, [activeTab, generalNotes, questionNotes, search]);

    const handleNoteClick = (note) => {
        setSelectedNoteId(note.noteId);
        setNoteType(note.type === "question" ? "question" : "general");
        setQuestionId(note.question?.id || note.question?._id || null);
        setNoteName(
            note.type === "question"
                ? note.question?.title || "Question note"
                : note.noteName || "Untitled"
        );
        setNoteContent(note.content || note.detail || "");
        setIsEditorOpen(true);
    };

    const handleSave = async () => {
        try {
            const baseUrl = import.meta.env.VITE_API_URL;

            const payload = {
                content: noteContent,
                ...(selectedNoteId && { noteId: selectedNoteId }),
                ...(noteType === "question"
                    ? { type: "question", question_id: questionId }
                    : { type: "general", noteName }),
            };

            if (noteType === "question" && !questionId) {
                toast.error("This note is missing its question. Please create a new note.");
                return;
            }

            const endpoint = selectedNoteId
                ? `${baseUrl}/api/notes/update`
                : `${baseUrl}/api/notes/create`;
            const method = selectedNoteId ? "put" : "post";

            await axios[method](endpoint, payload);

            fetchGeneralNotes();
            fetchQuestionNotes();
            setIsEditorOpen(false);
            setSelectedNoteId(null);
            setNoteContent("");
            setNoteName("");
            setQuestionId(null);

            toast.success(selectedNoteId ? "Note updated successfully!" : "Note created successfully!");
        } catch (error) {
            console.error("Error saving note:", error);
            toast.error("Something went wrong while saving the note.");
        }
    };

    const handleCreateNote = () => {
        setNoteContent("");
        setNoteName("");
        setSelectedNoteId(null);
        setQuestionId(null);
        setNoteType(activeTab);
        setIsEditorOpen(true);
    };

    const handleDeleteNote = async (noteId) => {
        try {
            await axios.delete(`${import.meta.env.VITE_API_URL}/api/notes/${noteId}`);
            toast.success("Note deleted successfully!");
            fetchGeneralNotes();
            fetchQuestionNotes();
            if (selectedNoteId === noteId) {
                setIsEditorOpen(false);
                setSelectedNoteId(null);
                setNoteContent("");
                setNoteName("");
                setQuestionId(null);
            }
        } catch (error) {
            console.error("Error deleting note:", error);
            toast.error("Failed to delete note.");
        }
    };

    return (
        <div className="w-full p-4 border shadow-sm lg:mb-8 overflow-auto">
            <section className="flex flex-col gap-4">
                <div className="flex justify-between items-center gap-4">
                    <div className="relative flex-grow max-w-md">
                        <Search className="absolute w-4 h-4 text-stone-700 right-3 top-1/2 -translate-y-1/2" />
                        <Input
                            placeholder="Search a note"
                            aria-label="Search notes"
                            className="w-full pr-10"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-[1fr_3fr] gap-4 h-[80vh]">
                    <Card className="p-3">
                        <nav>
                            <div className="flex gap-2">
                                <Button variant={activeTab === "question" ? "default" : "outline"} className="w-1/2 py-2" onClick={() => setActiveTab("question")}>Question Notes</Button>
                                <Button variant={activeTab === "general" ? "default" : "outline"} className="w-1/2 py-2" onClick={() => setActiveTab("general")}>General Notes</Button>
                            </div>
                            <div className="my-3 border-t"></div>
                            <div className="p-2 space-y-2">
                                {visibleNotes.length > 0 ? (
                                    visibleNotes.map((note) => (
                                        <div
                                            key={note.noteId}
                                            className={`p-2 flex justify-between items-center cursor-pointer rounded-md transition-all hover:bg-stone-200 ${
                                                selectedNoteId === note.noteId ? "bg-stone-300 font-semibold" : ""
                                            }`}
                                        >
                                            <div onClick={() => handleNoteClick(note)} className="flex-1 truncate">
                                                {activeTab === "general"
                                                    ? note.noteName || "Untitled"
                                                    : note.question?.title || "Untitled question"}
                                            </div>
                                            <FiTrash2
                                                className="text-rose-600 hover:text-red-700 cursor-pointer ml-2"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleDeleteNote(note.noteId);
                                                }}
                                            />
                                        </div>
                                    ))
                                ) : (
                                    <div className="text-center text-stone-600">
                                        {search ? "No matching notes" : activeTab === "general" ? "No Notes Found" : "No Questions Found"}
                                    </div>
                                )}
                            </div>
                        </nav>
                    </Card>
                    <Card className="flex-grow p-4 flex flex-col gap-4 min-h-96 overflow-auto">
                        {isEditorOpen ? (
                            <>
                                <div className="flex justify-end gap-2">
                                    <Button variant="destructive" onClick={() => setIsEditorOpen(false)}>Cancel</Button>
                                    <Button onClick={handleSave}>Save</Button>
                                </div>
                                <div className="flex flex-col">
                                    <label htmlFor="noteName" className="text-sm font-medium flex items-center gap-2">
                                        <FileText className="w-5 h-5" /> Note Name:
                                    </label>
                                    <Input id="noteName" placeholder="Untitled" maxLength={80} value={noteName} onChange={(e) => setNoteName(e.target.value)} disabled={noteType === "question"} />
                                </div>
                                <Editor
                                    apiKey={TINYMCE_API_KEY}
                                    value={noteContent}
                                    onEditorChange={(content) => setNoteContent(content)}
                                    init={{
                                        height: "100%",
                                        min_height: 300,
                                        menubar: false,
                                        plugins: "lists link image table code help wordcount",
                                        toolbar: "undo redo | formatselect | bold italic underline | alignleft aligncenter alignright alignjustify | bullist numlist | link image | code",
                                        content_style: "body { font-family: Arial, sans-serif; font-size: 14px; }"
                                    }}
                                />
                            </>
                        ) : (
                            <div className="flex justify-center items-center h-full">
                                <Button onClick={handleCreateNote} className="px-6 py-3 text-lg">Create Note</Button>
                            </div>
                        )}
                    </Card>
                </div>
            </section>
        </div>
    );
}
