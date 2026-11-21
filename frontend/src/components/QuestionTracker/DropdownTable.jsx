"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import { FaCheckCircle, FaRegCircle } from "react-icons/fa";
import { FiChevronDown, FiChevronUp, FiClipboard, FiSearch } from "react-icons/fi";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { FileText } from "lucide-react";
import { Badge } from "../ui/badge";
import { Card } from "../ui/card";
import { Table, TableBody, TableRow, TableCell } from "../ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../ui/sheet";
import { Input } from "../ui/input";
import { Editor } from "@tinymce/tinymce-react";
import { Button } from "../ui/button";

const TINYMCE_API_KEY = import.meta.env.VITE_TINYMCE_API_KEY;

export default function DropdownTable({ topics, sheetId }) {
    const [openTopics, setOpenTopics] = useState({});
    const [solvedQuestions, setSolvedQuestions] = useState(() => new Set());
    const [selectedQuestion, setSelectedQuestion] = useState(null);
    const [noteContent, setNoteContent] = useState("");
    const [noteName, setNoteName] = useState("");
    const [difficultyFilter, setDifficultyFilter] = useState("All");
    const [platformFilter, setPlatformFilter] = useState("All");
    const [searchQuery, setSearchQuery] = useState("");
    const [existingNote, setExistingNote] = useState(null);

    // Seed the solved set from the backend status included with each question.
    useEffect(() => {
        const initial = new Set();
        (Array.isArray(topics) ? topics : []).forEach((topic) => {
            (Array.isArray(topic?.questions) ? topic.questions : []).forEach((q) => {
                if (q?.status === "Completed") initial.add(q.questionId);
            });
        });
        setSolvedQuestions(initial);
    }, [topics]);

    const toggleTopic = (topic) => {
        setOpenTopics((prev) => ({ ...prev, [topic]: !prev[topic] }));
    };

    const markAsSolved = async (questionId) => {
        try {
            const response = await axios.post(`${import.meta.env.VITE_API_URL}/api/sheets/question/mark-solved`, {
                sheetId,
                questionId
            });
            // The endpoint toggles status; prefer its response message, then fall back to flipping.
            const message = response?.data?.message || "";
            const nowSolved = /marked as unsolved/i.test(message)
                ? false
                : /marked as solved/i.test(message)
                    ? true
                    : !solvedQuestions.has(questionId);
            setSolvedQuestions((prev) => {
                const next = new Set(prev);
                if (nowSolved) next.add(questionId);
                else next.delete(questionId);
                return next;
            });
            toast.success(nowSolved ? "Marked as solved" : "Marked as unsolved");
        } catch (error) {
            console.error("Error updating question status:", error);
            toast.error("Failed to update question status.");
        }
    };

    const fetchNoteForQuestion = async (question) => {
        if (!question.noteId) {
            setExistingNote(null);
            setNoteName(question.title);
            setNoteContent("");
            return;
        }

        try {
            const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/notes/${question.noteId}`);

            if (response.data.success) {
                setExistingNote(response.data.note);
                setNoteName(response.data.note.noteName || question.title);
                setNoteContent(response.data.note.content || "");
            } else {
                setExistingNote(null);
                setNoteName(question.title);
                setNoteContent("");
            }
        } catch (error) {
            console.error("Error fetching note:", error);
            setExistingNote(null);
            setNoteName(question.title);
            setNoteContent("");
        }
    };

    
    const handleSaveNote = async () => {
        if (!selectedQuestion || !noteContent || !noteName) return;
        try {
            const response = existingNote
                ? await axios.put(`${import.meta.env.VITE_API_URL}/api/notes/update`, {
                    content: noteContent,
                    noteId:selectedQuestion.noteId
                    
                })
                : await axios.post(`${import.meta.env.VITE_API_URL}/api/notes/create`, {
                    question_id: selectedQuestion.questionId,
                    content: noteContent,
                    type: "question" 
                });

            if (response.data.success) {
                setExistingNote(response.data.note);
                toast.success(existingNote ? "Note saved successfully!" : "Note created successfully!");
                setSelectedQuestion(null);
            }
        } catch (error) {
            console.error("Error saving note:", error);
            toast.error("Failed to save note. Please try again.");
        }
    };

    return (
        <div className="w-full space-y-4">
            {/* Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-4 mb-4">
                <div className="flex-1">
                    <label className="block text-sm text-stone-700 mb-1">Difficulty</label>
                    <select
                        value={difficultyFilter}
                        onChange={(e) => setDifficultyFilter(e.target.value)}
                        className="w-full px-3 py-2 bg-beige-50 border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                        <option value="All">All Difficulties</option>
                        <option value="Easy">Easy</option>
                        <option value="Medium">Medium</option>
                        <option value="Hard">Hard</option>
                    </select>
                </div>
                <div className="flex-1">
                    <label className="block text-sm text-stone-700 mb-1">Platform</label>
                    <select
                        value={platformFilter}
                        onChange={(e) => setPlatformFilter(e.target.value)}
                        className="w-full px-3 py-2 bg-beige-50 border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    >
                        <option value="All">All Platforms</option>
                        <option value="leetcode">LeetCode</option>
                        <option value="codeforces">Codeforces</option>
                        <option value="github">GitHub</option>
                        <option value="codechef">CodeChef</option>
                    </select>
                </div>
                <div className="flex-1">
                    <Input
                        type="text"
                        placeholder="Search questions..."
                        className="w-full px-3 py-2 bg-beige-50 border border-stone-200 rounded-md text-stone-700 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                    <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-600" />
                </div>
            </div>

            {(Array.isArray(topics) ? topics : []).map((topicData, index) => {
                const topicQuestions = Array.isArray(topicData?.questions) ? topicData.questions : [];
                return (
                <Card key={topicData?.topic ?? index} className="border rounded-lg overflow-hidden">
                    <div
                        className="flex justify-between items-center bg-orange-100 px-4 py-3 cursor-pointer"
                        onClick={() => toggleTopic(topicData.topic)}
                    >
                        <h3 className="font-semibold text-sm">{topicData.topic}</h3>
                        <span className="text-stone-600 flex items-center gap-2">
                            {topicQuestions.length} Questions
                            {openTopics[topicData.topic] ? <FiChevronUp /> : <FiChevronDown />}
                        </span>
                    </div>

                    {openTopics[topicData.topic] && (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableBody>
                                    {topicQuestions
                            .filter((q) => {
                                // Difficulty filter
                                const matchesDifficulty =
                                    difficultyFilter === "All" ||
                                    q.difficulty === difficultyFilter;

                                // Platform filter
                                const matchesPlatform =
                                    platformFilter === "All" ||
                                    q.platform === platformFilter;

                                // Search filter
                                const matchesSearch =
                                    searchQuery === "" ||
                                    (q.title || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
                                    (q.topic || "").toLowerCase().includes(searchQuery.toLowerCase());

                                return matchesDifficulty && matchesPlatform && matchesSearch;
                            })
                            .map((q) => {
                                        const isSolved = solvedQuestions.has(q.questionId);
                                        return (
                                            <TableRow key={q.questionId} className="hover:bg-stone-50">
                                                <TableCell>
                                                    <button onClick={() => markAsSolved(q.questionId)} className="focus:outline-none">
                                                        {isSolved ? <FaCheckCircle className="text-green-500 w-5 h-5" /> : <FaRegCircle className="text-green-500 w-5 h-5" />}
                                                    </button>
                                                </TableCell>
                                                <TableCell className="text-emerald-700 text-sm font-medium">
                                                    <a href={q.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
                                                        {q.title}
                                                    </a>
                                                </TableCell>
                                                <TableCell>
                                                    <img
                                                        src={q.platform === "leetcode"
                                                            ? "https://upload.wikimedia.org/wikipedia/commons/1/19/LeetCode_logo_black.png"
                                                            : "https://miro.medium.com/v2/resize:fit:799/0*ilw552fVUGbwIzbE.jpg"}
                                                        alt={q.platform}
                                                        className="w-6 h-6 rounded"
                                                    />
                                                </TableCell>
                                                <TableCell className={q.difficulty === "Hard" ? "text-rose-600" : q.difficulty === "Medium" ? "text-yellow-500" : "text-green-500"}>
                                                    {q.difficulty}
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex flex-wrap gap-1">
                                                        {(Array.isArray(q.topicTags) ? q.topicTags : []).slice(0, 2).map((tag, idx) => (
                                                            <Badge key={idx} variant="outline">{tag}</Badge>
                                                        ))}
                                                        {Array.isArray(q.topicTags) && q.topicTags.length > 2 && <Badge variant="outline">+{q.topicTags.length - 2}</Badge>}
                                                    </div>
                                                </TableCell>
                                                <TableCell>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() => {
                                                            setSelectedQuestion(q);
                                                            fetchNoteForQuestion(q);
                                                        }}
                                                    >
                                                        <FiClipboard className={`w-5 h-5 ${q.noteId ? "text-yellow-500" : "text-stone-600"}`} />
                                                    </Button>
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </Card>
                );
            })}

            {/* Note Editor Sheet */}
            <Sheet open={!!selectedQuestion} onOpenChange={() => setSelectedQuestion(null)}>
                <SheetContent side="right" className="w-screen max-w-[75vw]">
                    <SheetHeader>
                        <SheetTitle>{selectedQuestion?.title}</SheetTitle>
                    </SheetHeader>

                    <Card className="flex-grow p-3 flex flex-col gap-3 min-h-96 overflow-auto">
                        <div className="flex justify-end gap-2">
                            <Button onClick={handleSaveNote}>{existingNote ? "Save" : "Create"}</Button>
                        </div>
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-col">
                                <label htmlFor="noteName" className="text-sm font-medium flex items-center gap-2">
                                    <FileText className="w-5 h-5" />
                                    Note Name:
                                </label>
                                <Input id="noteName" placeholder="Untitled" maxLength={80} value={noteName} onChange={(e) => setNoteName(e.target.value)} />
                            </div>
                        </div>
                        <Editor
                            apiKey={TINYMCE_API_KEY}
                            value={noteContent}
                            onEditorChange={(content) => setNoteContent(content)}
                            init={{
                                height: 400,
                                min_height: 300,
                                resize: false,
                                menubar: false,
                                plugins: "lists link image table code help wordcount",
                                toolbar: "undo redo | formatselect | bold italic underline | alignleft aligncenter alignright alignjustify | bullist numlist | link image | code",
                                content_style: "body { font-family: Arial, sans-serif; font-size: 14px; }",
                            }}
                        />
                    </Card>
                </SheetContent>
            </Sheet>
        </div>
    );
}
