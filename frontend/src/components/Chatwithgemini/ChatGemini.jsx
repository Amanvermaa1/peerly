import { useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";

const createMessage = (type, text) => ({
    id:
        typeof crypto !== "undefined" && crypto.randomUUID
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
    type,
    text,
});

function ChatGemini() {
    const { user } = useSelector((state) => state.auth);

    const [question, setQuestion] = useState("");
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const chatContainerRef = useRef(null);
    const submittingRef = useRef(false);

    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop =
                chatContainerRef.current.scrollHeight;
        }
    }, [messages]);

    const handleAskQuestion = async () => {
        if (loading || submittingRef.current || !question.trim()) return;

        submittingRef.current = true;
        const askedQuestion = question;
        setLoading(true);
        setError("");
        setMessages((prev) => [...prev, createMessage("user", askedQuestion)]);

        try {
            const res = await axios.post(
                `${import.meta.env.VITE_API_URL}/api/aiagent`,
                { question: askedQuestion }
            );
            setMessages((prev) => [
                ...prev,
                createMessage("ai", res.data?.aiResponse || "No response received."),
            ]);
        } catch (err) {
            setError(
                err.response?.data?.message ||
                    err.message ||
                    "Something went wrong."
            );
        } finally {
            submittingRef.current = false;
            setLoading(false);
            setQuestion("");
        }
    };

    const suggestedPrompts = [
        "How can I improve my LeetCode consistency?",
        "What weaknesses do you see in my coding profile?",
        "Is my GitHub strong enough for product companies?",
        "How can I improve my resume based on my projects?",
        "What deadlines are coming up?",
        "What should I improve in my projects?",
    ];

    return (
        <div className="py-10 h-screen flex flex-col bg-gradient-to-b from-stone-50 via-beige-50 to-stone-50">
            {/* Header */}
            <div className="px-6 mb-4 text-center ">
                <h2 className="text-2xl font-bold text-stone-900 py-[20px]">
                    {user?.name ? `Hi ${user.name} 👋` : "Career AI Assistant"}
                </h2>
                <p className="text-stone-700 text-sm mt-1">
                    Your personalized mentor powered by your coding data
                </p>

                {/* Connected Platforms */}
                <div className="flex justify-center gap-3 mt-4 flex-wrap">
                    {user?.platforms?.leetcode && (
                        <span className="text-xs bg-amber-600/20 border border-amber-600/40 px-3 py-1 rounded-full text-amber-700">
                            LeetCode Connected
                        </span>
                    )}
                    {user?.platforms?.github && (
                        <span className="text-xs bg-emerald-700/20 border border-emerald-600/40 px-3 py-1 rounded-full text-emerald-700">
                            GitHub Synced
                        </span>
                    )}
                    {user?.platforms?.codeforces && (
                        <span className="text-xs bg-emerald-800/10 border border-emerald-800/40 px-3 py-1 rounded-full text-emerald-800">
                            Codeforces Linked
                        </span>
                    )}
                </div>
            </div>

            {/* Chat Area */}
            <div
                ref={chatContainerRef}
                className="flex-1 overflow-y-auto px-6 py-6 space-y-4"
            >
                {messages.length === 0 && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="h-full flex flex-col items-center justify-center text-center"
                    >
                        <h3 className="text-xl font-semibold text-stone-700 mb-3">
                            Ask me anything about your coding journey
                        </h3>
                        <p className="text-stone-700 max-w-md mb-6">
                            I analyze your LeetCode, GitHub, and resume data to give
                            personalized guidance.
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 w-full max-w-lg">
                            {suggestedPrompts.map((s) => (
                                <motion.button
                                    key={s}
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.97 }}
                                    onClick={() => setQuestion(s)}
                                    className="bg-beige-50/70 border border-stone-200 rounded-lg px-4 py-3 text-sm text-stone-700 hover:border-amber-600 hover:bg-beige-50 transition"
                                >
                                    {s}
                                </motion.button>
                            ))}
                        </div>
                    </motion.div>
                )}

                <AnimatePresence>
                    {messages.map((msg) => (
                        <motion.div
                            key={msg.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className={`flex md:px-[150px] ${
                                msg.type === "user" ? "justify-end" : "justify-start"
                            }`}
                        >
                            <div
                                className={`relative max-w-3xl p-4 rounded-2xl ${
                                    msg.type === "user"
                                        ? "bg-amber-600 text-white rounded-br-none"
                                        : "bg-beige-50/80 text-stone-700 border border-stone-200 rounded-bl-none"
                                }`}
                            >
                                {msg.type === "ai" && (
                                    <div className="absolute -left-2 top-0 w-4 h-4 bg-beige-50 rotate-45 border-l border-t border-stone-200" />
                                )}
                                {msg.type === "user" && (
                                    <div className="absolute -right-2 top-0 w-4 h-4 bg-amber-600 rotate-45" />
                                )}

                                <div className="flex items-start gap-3">
                                    {msg.type === "ai" && (
                                        <div className="w-7 h-7 rounded-full bg-gradient-to-r from-amber-500 to-amber-500 flex items-center justify-center text-xs font-bold text-white">
                                            AI
                                        </div>
                                    )}
                                    <p className="whitespace-pre-wrap leading-relaxed text-sm">
                                        {msg.text}
                                    </p>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </AnimatePresence>

                {loading && (
                    <div className="flex justify-start">
                        <div className="bg-beige-50/80 border border-stone-200 rounded-2xl rounded-bl-none p-4 flex gap-3">
                            <div className="w-7 h-7 rounded-full bg-gradient-to-r from-amber-500 to-amber-500 flex items-center justify-center text-xs font-bold text-white">
                                AI
                            </div>
                            <div className="flex gap-2 items-center">
                                <span className="w-2 h-2 bg-stone-300 rounded-full animate-bounce" />
                                <span className="w-2 h-2 bg-stone-300 rounded-full animate-bounce delay-150" />
                                <span className="w-2 h-2 bg-stone-300 rounded-full animate-bounce delay-300" />
                            </div>
                        </div>
                    </div>
                )}

                {error && (
                    <div className="flex justify-center">
                        <div className="bg-rose-50 border border-rose-300 text-rose-700 px-4 py-3 rounded-lg">
                            {error}
                        </div>
                    </div>
                )}
            </div>

            {/* Input */}
            <div className="border-t border-stone-200 bg-beige-50/90 backdrop-blur px-4 py-4">
                <div className="max-w-4xl mx-auto relative">
                    <input
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                handleAskQuestion();
                            }
                        }}
                        placeholder="Ask about your coding progress, resume, or interviews..."
                        className="w-full bg-beige-50 text-stone-700 rounded-xl py-4 pl-4 pr-16 outline-none focus:ring-2 focus:ring-amber-600"
                    />

                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={handleAskQuestion}
                        disabled={loading || !question.trim()}
                        className="absolute right-2 mt-1 bg-amber-600 hover:bg-amber-600 text-white p-3 rounded-xl disabled:opacity-60"
                    >
                        {loading ? "..." : "➤"}
                    </motion.button>

                    <p className="text-center text-xs text-stone-600 mt-2">
                        Press <span className="text-stone-700">Enter</span> to send
                    </p>
                </div>
            </div>
        </div>
    );
}

export default ChatGemini;
