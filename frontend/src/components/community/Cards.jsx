import { useEffect, useState } from "react";
import { ThreeDots } from "react-loader-spinner";
import ReactStars from "react-stars";
import { Link } from "react-router-dom";
import { Button } from "../ui/button";
import { v4 as v4 } from "uuid";
import { getDocs } from "firebase/firestore";
import { moviesRef } from "../../firebase/firebase";

const asArray = (value) => (Array.isArray(value) ? value : []);
const asNumber = (value) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
};

const Cards = () => {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [input, setinput] = useState("");
    const [likes, setLikes] = useState({}); // Track likes per item
    const [likedByMe, setLikedByMe] = useState(new Set());
    const [commentDrafts, setCommentDrafts] = useState({});
    const [openCommentFor, setOpenCommentFor] = useState(null);

    useEffect(() => {
        const getData = async () => {
            setLoading(true);
            setError("");
            try {
                const snapshot = await getDocs(moviesRef);
                setData(
                    snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
                );
            } catch (err) {
                setData([]);
                setError(
                    err?.message ||
                        "Activities are unavailable right now. Please try again later."
                );
            } finally {
                setLoading(false);
            }
        };
        getData();
    }, []);

    const visibleData = input
        ? data.filter((item) => {
              const query = input.trim().toLowerCase();
              return [item?.title, item?.category, item?.description].some(
                  (field) =>
                      typeof field === "string" &&
                      field.toLowerCase().includes(query)
              );
          })
        : data;

    const getLikeCount = (item) =>
        Math.max(
            0,
            likes[item.id] !== undefined
                ? likes[item.id]
                : asNumber(item.likeCount)
        );

    const toggleLike = (item) => {
        const wasLiked = likedByMe.has(item.id);
        setLikedByMe((prev) => {
            const newSet = new Set(prev);
            if (newSet.has(item.id)) {
                newSet.delete(item.id);
            } else {
                newSet.add(item.id);
            }
            return newSet;
        });
        setLikes((prevLikes) => ({
            ...prevLikes,
            [item.id]: Math.max(
                0,
                (prevLikes[item.id] !== undefined
                    ? prevLikes[item.id]
                    : asNumber(item.likeCount)) + (wasLiked ? -1 : 1)
            ),
        }));
    };

    const addComment = (id, text) => {
        const trimmed = (text || "").trim();
        if (!trimmed) return;

        const comment = {
            id: v4(),
            text: trimmed,
            author: "You",
            createdAt: new Date().toISOString(),
        };
        setData((prev) =>
            prev.map((item) =>
                item.id === id
                    ? { ...item, comments: [...asArray(item.comments), comment] }
                    : item
            )
        );
        setCommentDrafts((prev) => ({ ...prev, [id]: "" }));
    };

    const sharePost = (item) => {
        const url = `${window.location.origin}/detail/${item.id}`;
        if (navigator.clipboard?.writeText) {
            navigator.clipboard
                .writeText(url)
                .then(() => alert("Link copied to clipboard!"))
                .catch(() => window.prompt("Copy this link:", url));
        } else {
            window.prompt("Copy this link:", url);
        }
    };

    const preventNavigation = (event, action) => {
        event.preventDefault();
        event.stopPropagation();
        action();
    };

    return (
        <div className="min-h-screen py-[80px] px-4 bg-gradient-to-b from-[#faf8f4] via-[#faf8f4] to-[#faf8f4] text-stone-700">
            <div className="max-w-7xl mx-auto">
                {/* Top Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                    <Link to="/addactivities">
                        <Button className="bg-emerald-700 hover:bg-emerald-700 text-white rounded-lg">
                            + Add New
                        </Button>
                    </Link>

                    <select
                        className="w-full sm:w-[300px] bg-beige-50 border border-stone-200 rounded-lg px-4 py-2 text-stone-700 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        value={input}
                        onChange={(e) => setinput(e.target.value)}
                    >
                        <option value="">All Categories</option>
                        <option value="Academics & Research">
                            Academics & Research
                        </option>
                        <option value="Projects & Hackathons">
                            Projects & Hackathons
                        </option>
                        <option value="Events & Fests">Events & Fests</option>
                        <option value="Clubs & Communities">
                            Clubs & Communities
                        </option>
                        <option value="Social Impact / Volunteering">
                            Social Impact / Volunteering
                        </option>
                        <option value="Startups & Innovation">
                            Startups & Innovation
                        </option>
                        <option value="Creativity & Design">
                            Creativity & Design
                        </option>
                        <option value="Achievements & Awards">
                            Achievements & Awards
                        </option>
                        <option value="Sports & Fitness">Sports & Fitness</option>
                        <option value="Others">Others</option>
                    </select>
                </div>

                {error && (
                    <p className="mb-6 text-sm text-rose-700 bg-rose-50 border border-rose-300 rounded-lg px-4 py-3">
                        {error}
                    </p>
                )}

                {/* Loader */}
                {loading ? (
                    <div className="flex justify-center items-center h-[60vh]">
                        <ThreeDots height={40} color="#047857" />
                    </div>
                ) : visibleData.length === 0 ? (
                    <div className="text-center text-stone-700 py-20">
                        {input
                            ? `No activities found in ${input}.`
                            : "No activities found yet. Be the first to add one!"}
                    </div>
                ) : (
                    <div className="grid gap-6 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                        {visibleData.map((item) => {
                            const rated = Math.max(0, asNumber(item.rated));
                            const ratingValue = Math.min(
                                5,
                                rated > 0
                                    ? asNumber(item.rating) / rated
                                    : asNumber(item.rating)
                            );
                            const comments = asArray(item.comments);
                            return (
                                <Link
                                    to={`/detail/${item.id}`}
                                    key={item.id}
                                    className="underline underline-offset-2 hover:text-emerald-700"
                                >
                                    <div className="bg-beige-50/80 backdrop-blur border border-stone-200 rounded-xl overflow-hidden hover:-translate-y-2 hover:border-stone-200 transition-all duration-300 shadow-lg">
                                        <img
                                            src={item.image || "/campus.png"}
                                            alt={item.title || "Activity"}
                                            className="w-full h-48 sm:h-56 object-cover"
                                        />

                                        <div className="p-4 flex flex-col justify-between flex-1">
                                            <h2 className="text-sm font-semibold text-stone-700 line-clamp-1">
                                                {item.title}
                                            </h2>

                                            <div className="flex items-center gap-2 text-xs mb-2">
                                                <span className="text-stone-700">
                                                    Author:
                                                </span>
                                                <span className="text-stone-700">
                                                    {item.author ||
                                                        item.Author ||
                                                        "Unknown"}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-2 mb-3">
                                                <ReactStars
                                                    size={12}
                                                    half
                                                    value={ratingValue}
                                                    edit={false}
                                                />
                                                <span className="text-stone-700">
                                                    {ratingValue.toFixed(1)} ({rated}{" "}
                                                    votes)
                                                </span>
                                            </div>

                                            {/* Like, Comment & Share Bar */}
                                            <div className="flex items-center justify-between pt-3 border-t border-stone-200/70">
                                                <button
                                                    type="button"
                                                    className="flex items-center gap-2 cursor-pointer"
                                                    onClick={(event) =>
                                                        preventNavigation(event, () =>
                                                            toggleLike(item)
                                                        )
                                                    }
                                                >
                                                    <svg
                                                        width={18}
                                                        height={18}
                                                        fill={
                                                            likedByMe.has(item.id)
                                                                ? "#ff0000"
                                                                : "#ffffff"
                                                        }
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 8.05.77l3.1 2.93 2.15-3.09 1.32-1.45c.6-.54 1.42-.4 2.32.7l.66.45c.66.33 1.45.03 2.32-.66l-.66-.45c-.66-.33-1.42-.7-2.32-.7zM12 3.55c-3.87 0-7 3.13-7 7 0 3.87 3.13 7 7 7 0 2.87-2.13 5.5-5.47 6.14l.08.08c.74.74 1.98.75 2.69.28l.09-.09c.75-1.07 1.08-2.26 1.08-3.28 0-3.86-3.13-7-7-7z" />
                                                    </svg>
                                                    <span className="text-xs text-stone-700 like-count">
                                                        {getLikeCount(item)}
                                                    </span>
                                                </button>

                                                <button
                                                    type="button"
                                                    className="flex items-center gap-2 text-sm text-stone-700"
                                                    onClick={(event) =>
                                                        preventNavigation(event, () =>
                                                            setOpenCommentFor(
                                                                (prev) =>
                                                                    prev === item.id
                                                                        ? null
                                                                        : item.id
                                                            )
                                                        )
                                                    }
                                                >
                                                    <svg
                                                        width={18}
                                                        height={18}
                                                        fill="#fff"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
                                                    </svg>
                                                    <span className="text-xs text-stone-700">
                                                        {comments.length} Comment
                                                        {comments.length === 1 ? "" : "s"}
                                                    </span>
                                                </button>

                                                <button
                                                    type="button"
                                                    className="flex items-center gap-2 text-sm text-stone-700"
                                                    onClick={(event) =>
                                                        preventNavigation(event, () =>
                                                            sharePost(item)
                                                        )
                                                    }
                                                >
                                                    <svg
                                                        width={18}
                                                        height={18}
                                                        fill="#fff"
                                                        viewBox="0 0 24 24"
                                                    >
                                                        <path d="M16.73 4.13c-.45-.66-1.03-.98-1.65-.98-1.29 0-2.18.67-2.73 1.39l-1.1 2.08c-.25.47-.25 1.23.25 1.7l1.26 2.23c.58.44 1.56.44 2.14 0l1.2-2.22c.53-.47.25-1.23-.25-1.7l-1.07-2.05zm-1.72 2.08l-.65 1.33c-.17.33-.51.66-.88.66-.36 0-.68-.3-.88-.66l-.65-1.32c-.17-.33-.17-.79 0-1.1l1.06-2.05c.22-.45.56-.75.97-.75.31 0 .66.1.89.28l1.03 1.97c.14.26.22.4.22.52v1.88l1.08.86c.1.1.2.2.3.3l.8 1.6c.1.26.07.53.02.75l-1.34 2.55c-.1.22-.25.48-.32.68l-1.56-1.25c-.12-.1-.12-.22 0-.32l1.26-2.25c.24-.43.5-.77.88-1.03l1.68-3.05c.12-.23.12-.45 0-.68zM7.05 14.05c-1.72 0-3.12.88-3.12 2.05 0 1.17.8 2.12 2.13 2.05l.96 1.83c.34.66.88 1.15 1.59 1.15s1.25.49 1.59 1.15l.96-1.83c1.33 0 2.13-.88 2.13-2.05 0-1.17-.8-2.05-3.13-2.05z" />
                                                    </svg>
                                                    Share
                                                </button>
                                            </div>

                                            {openCommentFor === item.id && (
                                                <div
                                                    className="mt-3 flex gap-2"
                                                    onClick={(event) => {
                                                        event.preventDefault();
                                                        event.stopPropagation();
                                                    }}
                                                >
                                                    <input
                                                        type="text"
                                                        value={commentDrafts[item.id] || ""}
                                                        placeholder="Write a comment..."
                                                        onChange={(e) =>
                                                            setCommentDrafts((prev) => ({
                                                                ...prev,
                                                                [item.id]: e.target.value,
                                                            }))
                                                        }
                                                        onKeyDown={(e) => {
                                                            if (e.key === "Enter") {
                                                                e.preventDefault();
                                                                addComment(
                                                                    item.id,
                                                                    commentDrafts[
                                                                        item.id
                                                                    ] || ""
                                                                );
                                                            }
                                                        }}
                                                        className="flex-1 min-w-0 bg-beige-50 border border-stone-200 rounded px-2 py-1 text-xs text-stone-700"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={(e) =>
                                                            preventNavigation(e, () =>
                                                                addComment(
                                                                    item.id,
                                                                    commentDrafts[
                                                                        item.id
                                                                    ] || ""
                                                                )
                                                            )
                                                        }
                                                        className="text-xs bg-emerald-700 text-white px-2 rounded"
                                                    >
                                                        Post
                                                    </button>
                                                </div>
                                            )}

                                            {comments.length > 0 ? (
                                                <div className="mt-3 pt-3 border-t border-stone-200/70">
                                                    <div className="flex items-center gap-2 text-xs text-stone-700 mb-1">
                                                        {comments.length} Comments
                                                    </div>
                                                    {comments.slice(0, 3).map((comment) => (
                                                        <div
                                                            key={comment.id}
                                                            className="flex items-center gap-2 text-xs"
                                                        >
                                                            <span className="text-stone-600 font-medium">
                                                                {comment.author}
                                                            </span>
                                                            <span className="text-stone-700 opacity-80">
                                                                {comment.text}
                                                            </span>
                                                        </div>
                                                    ))}
                                                    {comments.length > 3 && (
                                                        <div className="text-xs text-stone-600 mt-1">
                                                            + {comments.length - 3} more
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="mt-3 pt-3 text-xs text-stone-600">
                                                    No comments yet. Be the first!
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </Link>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Cards;
