import { FaCheckCircle, FaRegCircle, FaStickyNote, FaStar, FaTrash } from "react-icons/fa";

// Reusable presentational row. All data and behaviour are supplied by the parent.
const CodingSheetItem = ({ question, onToggleSolved, onOpenNote }) => {
    if (!question) return null;

    const {
        title = "Untitled question",
        platform = "leetcode",
        url,
        difficulty = "Easy",
        topicTags = [],
        status,
        date,
        solved,
    } = question;

    const isSolved = typeof solved === "boolean"
        ? solved
        : status === "Completed" || status === "Solved";

    const difficultyColor =
        difficulty === "Hard" ? "text-rose-600" :
        difficulty === "Medium" ? "text-yellow-500" :
        "text-green-500";

    return (
        <ul className="relative cursor-pointer bg-beige-50 dark:bg-darkBox-900 hover:bg-stone-100 dark:hover:bg-darkBox-800 flex flex-col items-center justify-between w-full gap-0.5 p-1 border rounded-md dark:border-darkBorder-800">
            <div className="flex flex-col w-full">
                <div className="flex flex-row w-full gap-1">
                    <div className="w-[10%] sm:w-[4%] p-2 flex justify-center items-center">
                        <button
                            type="button"
                            aria-label={isSolved ? "Mark as unsolved" : "Mark as solved"}
                            onClick={() => onToggleSolved?.(question)}
                            className="focus:outline-none"
                        >
                            {isSolved
                                ? <FaCheckCircle className="w-5 h-5 text-green-500" />
                                : <FaRegCircle className="w-5 h-5 text-stone-700" />}
                        </button>
                    </div>

                    <div className="w-[70%] sm:w-[40%] flex items-center">
                        {url ? (
                            <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full text-xs md:text-[14px] font-[450] text-stone-900 dark:text-darkText-300 hover:underline truncate"
                            >
                                {title}
                            </a>
                        ) : (
                            <span className="w-full text-xs md:text-[14px] font-[450] text-stone-900 dark:text-darkText-300 truncate">
                                {title}
                            </span>
                        )}
                    </div>

                    {url && (
                        <div className="w-0 hidden sm:flex sm:w-[10%] justify-center items-center">
                            <span className="text-xs font-semibold uppercase text-stone-600">{platform}</span>
                        </div>
                    )}

                    <div className="w-[25%] md:w-[10%] dark:text-white flex justify-center items-center">
                        <p className={`min-w-[60px] rounded-md text-center text-xs font-semibold py-0.5 ${difficultyColor}`}>
                            {difficulty}
                        </p>
                    </div>

                    <div className="w-0 sm:w-[20%] md:w-[14%] hidden sm:flex justify-center items-center gap-4">
                        <FaStar className="text-yellow-500" />
                        <button type="button" aria-label="Open note" onClick={() => onOpenNote?.(question)}>
                            <FaStickyNote className={question.noteId ? "text-yellow-500" : "text-stone-600"} />
                        </button>
                        <button type="button" aria-label="Remove question" onClick={() => onToggleSolved?.(question)}>
                            <FaTrash className="text-stone-600" />
                        </button>
                    </div>
                </div>

                <div className="items-center hidden w-full sm:flex">
                    <div className="w-[4%] h-2 rounded-md" />
                    <div className="flex justify-between w-full">
                        <div className="flex items-center overflow-y-scroll no-scrollbar">
                            {(Array.isArray(topicTags) ? topicTags : []).slice(0, 3).map((tag, index) => (
                                <span key={`${tag}-${index}`} title={tag} className="style-tag">{tag}</span>
                            ))}
                        </div>
                        {date && (
                            <div className="flex w-[17.5%] justify-end items-center gap-2">
                                <p className="text-[11px] whitespace-nowrap text-stone-700">{date}</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </ul>
    );
};

export default CodingSheetItem;
