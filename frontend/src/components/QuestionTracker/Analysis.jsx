import { useEffect, useState } from "react";
import axios from "axios";

const DIFFICULTIES = ["Easy", "Medium", "Hard"];

const countBy = (questions, key) =>
    questions.reduce((acc, question) => {
        const raw = question?.[key];
        const label = typeof raw === "string" && raw.trim()
            ? raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase()
            : "Unknown";
        acc[label] = (acc[label] || 0) + 1;
        return acc;
    }, {});

const Breakdown = ({ title, counts }) => {
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const max = Math.max(...entries.map(([, count]) => count), 1);

    return (
        <div className="p-5 bg-beige-50 border rounded-lg shadow-sm">
            <h3 className="text-lg font-semibold text-stone-900 mb-4">{title}</h3>
            {entries.length === 0 ? (
                <p className="text-sm text-stone-600">No data yet.</p>
            ) : (
                <div className="space-y-3">
                    {entries.map(([label, count]) => (
                        <div key={label}>
                            <div className="flex justify-between text-sm text-stone-600 mb-1">
                                <span>{label}</span>
                                <span>{count}</span>
                            </div>
                            <div className="w-full h-2 bg-stone-100 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-orange-500 rounded-full"
                                    style={{ width: `${(count / max) * 100}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

function Analysis() {
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchSolved = async () => {
            try {
                const response = await axios.get(`${import.meta.env.VITE_API_URL}/api/sheets/solved`);
                setQuestions(Array.isArray(response.data?.data) ? response.data.data : []);
            } catch {
                setError("Failed to load your solved questions. Please try again.");
            } finally {
                setLoading(false);
            }
        };
        fetchSolved();
    }, []);

    if (loading) {
        return <p className="p-6 text-sm text-stone-600">Loading your analysis…</p>;
    }

    if (error) {
        return <p className="p-6 text-sm text-rose-600">{error}</p>;
    }

    const difficultyCounts = countBy(questions, "difficulty");
    const orderedDifficulty = Object.fromEntries(
        DIFFICULTIES.filter((d) => difficultyCounts[d]).map((d) => [d, difficultyCounts[d]])
    );
    Object.keys(difficultyCounts)
        .filter((key) => !DIFFICULTIES.includes(key))
        .forEach((key) => { orderedDifficulty[key] = difficultyCounts[key]; });

    return (
        <div className="w-full p-3 md:p-4 overflow-auto border-none shadow-sm lg:mb-8 no-scrollbar md:border lg:h-screen dark:bg-dark-900 dark:border-darkBorder-800">
            <section className="w-full md:p-4">
                <h2 className="text-2xl font-semibold text-stone-900 dark:text-darkText-300">
                    Your Progress
                </h2>
                <p className="text-sm text-stone-600 mb-6">
                    A breakdown of the questions you have marked as solved.
                </p>

                {questions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center text-stone-600 min-h-[50vh] text-center">
                        <p className="text-2xl font-medium text-stone-800 dark:text-darkText-300">
                            Unlock Your Insights
                        </p>
                        <p className="mt-2 max-w-md">
                            Add solved questions to your workspace to track progress and see insights!
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
                            <div className="p-4 bg-beige-50 border rounded-lg shadow-sm text-center">
                                <p className="text-sm text-stone-600">Total solved</p>
                                <p className="text-3xl font-bold text-stone-900">{questions.length}</p>
                            </div>
                            <div className="p-4 bg-beige-50 border rounded-lg shadow-sm text-center">
                                <p className="text-sm text-stone-600">Platforms used</p>
                                <p className="text-3xl font-bold text-stone-900">
                                    {Object.keys(countBy(questions, "platform")).length}
                                </p>
                            </div>
                            <div className="p-4 bg-beige-50 border rounded-lg shadow-sm text-center">
                                <p className="text-sm text-stone-600">Easy solved</p>
                                <p className="text-3xl font-bold text-green-600">
                                    {difficultyCounts.Easy || 0}
                                </p>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <Breakdown title="By Difficulty" counts={orderedDifficulty} />
                            <Breakdown title="By Platform" counts={countBy(questions, "platform")} />
                        </div>
                    </>
                )}
            </section>
        </div>
    );
}

export default Analysis;
