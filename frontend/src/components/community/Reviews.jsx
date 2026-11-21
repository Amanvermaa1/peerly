import React, { useCallback, useEffect, useState } from "react";
import { db } from "../../firebase/firebase";
import {
    addDoc,
    collection,
    doc,
    updateDoc,
    deleteDoc,
    getDoc,
    getDocs,
    query,
    orderBy,
} from "firebase/firestore";
import { ThreeDots } from "react-loader-spinner";
import swal from "sweetalert";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";

const Reviews = ({ id }) => {
    const navigate = useNavigate();
    const [rating, setRating] = useState(0);
    const [loading, setLoading] = useState(false);
    const [reviewsLoading, setReviewsLoading] = useState(false);
    const [form, setForm] = useState("");
    const [data, setData] = useState([]);
    const [error, setError] = useState("");
    const { user } = useSelector((state) => state.auth);

    const currentUser = user?.name || user?.email || "Anonymous";

    const refreshReviews = useCallback(async () => {
        if (!id) return [];
        const reviewsRef = query(
            collection(db, "movies", id, "reviews"),
            orderBy("createdAt", "desc")
        );
        const snapshot = await getDocs(reviewsRef);
        const reviews = snapshot.docs.map((reviewDoc) => ({
            id: reviewDoc.id,
            ...reviewDoc.data(),
        }));
        setData(reviews);
        return reviews;
    }, [id]);

    useEffect(() => {
        const loadReviews = async () => {
            if (!id) return;
            setReviewsLoading(true);
            setError("");
            try {
                await refreshReviews();
            } catch (err) {
                setError(err?.message || "Unable to load reviews.");
            } finally {
                setReviewsLoading(false);
            }
        };
        loadReviews();
    }, [id, refreshReviews]);

    const sendReview = async () => {
        if (!user) {
            navigate("/login");
            return;
        }
        if (!form.trim() || rating < 1) return;

        setLoading(true);
        setError("");
        try {
            await addDoc(collection(db, "movies", id, "reviews"), {
                rating,
                text: form.trim(),
                author: currentUser,
                createdAt: new Date().toISOString(),
                postId: id,
            });
            setForm("");
            setRating(0);
            await refreshReviews();
        } catch (err) {
            setError(err?.message || "Could not post your review.");
        } finally {
            setLoading(false);
        }
    };

    const toggleLike = async (reviewId) => {
        if (!user) {
            navigate("/login");
            return;
        }
        try {
            const reviewRef = doc(db, "movies", id, "reviews", reviewId);
            const reviewDoc = await getDoc(reviewRef);
            if (!reviewDoc.exists()) return;

            const currentLikes = Number(reviewDoc.data()?.likes) || 0;
            await updateDoc(reviewRef, { likes: currentLikes + 1 });
            await refreshReviews();
        } catch (err) {
            setError(err?.message || "Could not like this review.");
        }
    };

    const deleteReview = async (reviewId, author) => {
        if (!user) {
            navigate("/login");
            return;
        }
        if (author !== currentUser) {
            swal({
                title: "You can only delete your own reviews.",
                icon: "error",
                buttons: false,
                timer: 3000,
            });
            return;
        }

        const confirmed = await swal({
            title: "Delete this review?",
            icon: "warning",
            buttons: true,
            dangerMode: true,
        });
        if (!confirmed) return;

        try {
            await deleteDoc(doc(db, "movies", id, "reviews", reviewId));
            await refreshReviews();
        } catch (err) {
            setError(err?.message || "Could not delete this review.");
        }
    };

    return (
        <div className="space-y-6">
            {/* Reviews Form */}
            <div className="bg-beige-50/80 backdrop-blur border border-stone-200 rounded-lg p-6">
                <div className="flex items-center gap-3 mb-4">
                    <h2 className="text-xl font-bold text-stone-900">Write a Review</h2>
                    {user ? (
                        <div className="text-sm text-stone-700">
                            Posted as {currentUser}
                        </div>
                    ) : (
                        <button
                            onClick={() => navigate("/login")}
                            className="text-emerald-700 hover:text-emerald-700 text-sm underline"
                        >
                            Login
                        </button>
                    )}
                </div>

                {error && (
                    <p className="mb-4 text-sm text-rose-700">{error}</p>
                )}

                <div className="mb-4">
                    <div className="flex items-center gap-2 text-stone-700 text-sm mb-2">
                        <span>Rating:</span>
                        {[...Array(5)].map((_, i) => (
                            <React.Fragment key={i}>
                                <svg
                                    width={20}
                                    height={20}
                                    fill={rating > i ? "#ffd700" : "#4a4a4a"}
                                    viewBox="0 0 24 24"
                                    className="cursor-pointer hover:fill-yellow-500 transition-colors"
                                    onClick={() => setRating(i + 1)}
                                >
                                    <path d="M12 2l-5 5v11l5 5v-11l-5-5V3l5-5v11l5-5V3ZM12 3L2 12h3v9H9v5h5v-5h7v5h-5v9H3V7h9Z" />
                                </svg>
                            </React.Fragment>
                        ))}
                    </div>

                    <textarea
                        value={form}
                        onChange={(e) => setForm(e.target.value)}
                        placeholder="Write your review here..."
                        className="w-full bg-beige-50 border border-stone-200 rounded-lg px-4 py-3 text-stone-700 focus:outline-none focus:ring-2 focus:ring-emerald-600 resize-none min-h-[120px]"
                        rows={3}
                    />
                </div>

                <div className="flex items-center justify-between">
                    <p className="text-sm text-stone-700">
                        {rating > 0
                            ? `${rating}/5 ${"-".repeat(
                                  Math.max(0, Math.min(5, rating))
                              )}`
                            : "Select a rating"}
                        {rating < 5 && rating > 0
                            ? ` (${5 - rating} more)`
                            : ""}
                    </p>
                    <button
                        onClick={sendReview}
                        disabled={!form.trim() || !user || rating < 1 || loading}
                        className="bg-emerald-700 hover:bg-emerald-700 text-white rounded-lg px-6 py-2 text-sm font-medium transition-colors disabled:opacity-50"
                    >
                        {loading ? "Posting..." : "Post Review"}
                    </button>
                </div>
            </div>

            {/* Reviews List */}
            <div className="bg-beige-50/80 backdrop-blur border border-stone-200 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold text-stone-900">Reviews</h2>
                    <span className="text-sm text-stone-700">
                        {data.length} {data.length === 1 ? "review" : "reviews"}
                    </span>
                </div>

                {reviewsLoading ? (
                    <div className="h-[200px] flex items-center justify-center">
                        <ThreeDots height={30} color="#047857" />
                    </div>
                ) : data.length === 0 ? (
                    <p className="text-sm text-stone-600">
                        No reviews yet. Be the first to review!
                    </p>
                ) : (
                    <div className="space-y-4 max-h-96 overflow-y-auto">
                        {data.map((review) => (
                            <div
                                key={review.id}
                                className="flex items-start gap-3 p-3 bg-beige-50 rounded-lg"
                            >
                                {/* Rating */}
                                <div className="flex gap-1 text-yellow-500">
                                    {[...Array(5)].map((_, i) => (
                                        <React.Fragment key={i}>
                                            <svg
                                                width={16}
                                                height={16}
                                                fill={
                                                    Number(review.rating) > i
                                                        ? "#ffd700"
                                                        : "#4a4a4a"
                                                }
                                                viewBox="0 0 24 24"
                                            >
                                                <path d="M12 2l-5 5v11l5 5v-11l-5-5V3l5-5v11l5-5V3ZM12 3L2 12h3v9H9v5h5v-5h7v5h-5v9H3V7h9Z" />
                                            </svg>
                                        </React.Fragment>
                                    ))}
                                </div>

                                {/* Review Details */}
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm text-stone-700 line-clamp-2">
                                        {review.text}
                                    </p>
                                    <p className="text-xs text-stone-600 mt-1">
                                        {review.author} •{" "}
                                        {review.createdAt
                                            ? new Date(
                                                  review.createdAt
                                              ).toLocaleDateString()
                                            : "Unknown date"}
                                    </p>
                                </div>

                                {/* Like button for each review */}
                                <div className="ml-4 text-stone-700 text-sm">
                                    <svg
                                        width={16}
                                        height={16}
                                        fill="#fff"
                                        viewBox="0 0 24 24"
                                        className="cursor-pointer hover:text-rose-600 transition-colors"
                                        onClick={() => toggleLike(review.id)}
                                    >
                                        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 8.05.77l3.1 2.93 2.15-3.09 1.32-1.45c.6-.54 1.42-.4 2.32.7l.66.45c.66.33 1.45.03 2.32-.66l-.66-.45c-.66-.33-1.42-.7-2.32-.7zM12 3.55c-3.87 0-7 3.13-7 7 0 3.87 3.13 7 7 7 0 2.87-2.13 5.5-5.47 6.14l.08.08c.74.74 1.98.75 2.69.28l.09-.09c.75-1.07 1.08-2.26 1.08-3.28 0-3.86-3.13-7-7-7z" />
                                    </svg>
                                    <span className="ml-1 text-xs text-stone-700">
                                        {review.likes || 0} like
                                        {review.likes === 1 ? "" : "s"}
                                    </span>
                                </div>

                                {review.author === currentUser && (
                                    <button
                                        onClick={() =>
                                            deleteReview(review.id, review.author)
                                        }
                                        className="text-xs text-rose-600 hover:text-rose-700"
                                    >
                                        Delete
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Reviews;
