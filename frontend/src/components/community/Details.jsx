import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";
import { db } from "../../firebase/firebase";
import {
    doc,
    getDoc,
    getDocs,
    collection,
    query,
    orderBy,
} from "firebase/firestore";
import { ThreeCircles } from "react-loader-spinner";
import Reviews from "./Reviews";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { v4 as v4 } from "uuid";

const Details = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [data, setData] = useState({
    title: "",
    Author: "",
    image: "",
    description: "",
    category: "",
    video: "",
    rating: 0,
    rated: 0,
    likeCount: 0,
    isLiked: false,
    comments: [],
  });

  const [loading, setLoading] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [newComment, setNewComment] = useState("");

  // Load post details
  useEffect(() => {
    async function getData() {
      setLoading(true);
      setNotFound(false);
      setError("");
      try {
        const _doc = doc(db, "movies", id);
        const _data = await getDoc(_doc);
        if (!_data.exists()) {
          setNotFound(true);
          return;
        }
        setData({ ..._data.data(), id: _data.id });
      } catch (err) {
        setError(err?.message || "Unable to load this activity right now.");
      } finally {
        setLoading(false);
      }
    }
    getData();
  }, [id]);

  // Load comments from Firestore
  useEffect(() => {
    async function loadComments() {
      if (!id) return;
      try {
        const postsRef = collection(db, "movies", id, "comments");
        const q = query(postsRef, orderBy("createdAt", "desc"));
        const snapshot = await getDocs(q);
        const comments = snapshot.docs.map((commentDoc) => ({
          id: commentDoc.id,
          ...commentDoc.data(),
        }));
        setData((prev) => ({ ...prev, comments }));
      } catch (err) {
        // Comments are optional; the post should still be viewable.
        console.error("Error loading comments:", err);
      }
    }
    loadComments();
  }, [id]);

  // Likes live in the Express API; Firestore still owns post content/comments.
  useEffect(() => {
    if (!id) return undefined;
    let active = true;

    const loadLike = async () => {
      try {
        const response = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/activities/${id}/like`
        );
        if (!active) return;
        const likeCount = Number(response.data?.likeCount);
        setData((prev) => ({
          ...prev,
          isLiked: Boolean(response.data?.liked),
          likeCount: Number.isFinite(likeCount)
            ? Math.max(0, likeCount)
            : prev.likeCount,
        }));
      } catch {
        // Like state is optional; keep the Firestore values in place.
      }
    };

    loadLike();
    return () => {
      active = false;
    };
  }, [id]);

  const toggleLike = async () => {
    if (!user) {
      navigate("/login");
      return;
    }

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/activities/${id}/like`,
        { liked: !data.isLiked }
      );
      const likeCount = Number(response.data?.likeCount);
      setData((prev) => ({
        ...prev,
        isLiked: Boolean(response.data?.liked),
        likeCount: Number.isFinite(likeCount)
          ? Math.max(0, likeCount)
          : prev.likeCount,
      }));
    } catch (err) {
      console.error("Error saving like:", err);
      setError("Your like could not be saved. Please try again.");
    }
  };

  const addCommentHandler = async () => {
    if (!newComment.trim()) return;
    if (!user) {
      navigate("/login");
      return;
    }

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/api/activities/${id}/comments`,
        { text: newComment }
      );
      const saved = response.data || {};

      setData((prev) => ({
        ...prev,
        comments: [
          ...(prev.comments || []),
          {
            id: saved.id || v4(),
            text: saved.text || newComment,
            author: saved.author || user.name || user.email || "Anonymous",
            createdAt: saved.createdAt || new Date().toISOString(),
          },
        ],
      }));
      setNewComment("");
    } catch (error) {
      console.error("Error adding comment:", error);
    }
  };

  const sharePost = () => {
    const url = `${window.location.origin}/detail/${id}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => alert("Link copied to clipboard!"))
        .catch(() => window.prompt("Copy this link:", url));
    } else {
      window.prompt("Copy this link:", url);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <ThreeCircles height={60} color="#047857" />
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="min-h-screen pt-[100px] px-4 flex flex-col items-center justify-center gap-5 bg-stone-50 text-stone-700">
        <h1 className="text-2xl font-bold">Activity not found</h1>
        <p className="text-stone-700 text-sm">
          This activity may have been removed or the link is incorrect.
        </p>
        <Link
          to="/activities"
          className="px-5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-700 text-white"
        >
          Back to Community
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-[100px] px-4 bg-gradient-to-b from-[#faf8f4] via-[#faf8f4] to-[#faf8f4] text-stone-700">
      <div className="max-w-7xl mx-auto">
        {error && (
          <p className="mb-4 text-sm text-rose-700 bg-rose-50 border border-rose-300 rounded-lg px-4 py-3">
            {error}
          </p>
        )}
        <nav className="flex items-center justify-between px-6 py-4 border-b border-stone-200/70">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold text-stone-900">{data.title}</h1>
            <Link to="/community" className="text-sm text-stone-700 hover:text-emerald-700">
              ← Back to Community
            </Link>
          </div>
          
          {/* Like & Share */}
          <div className="flex items-center gap-4">
            <div
              className={`flex items-center gap-2 cursor-pointer ${
                data.isLiked ? "text-rose-600" : "text-stone-700"
              }`}
              onClick={toggleLike}
            >
              <svg
                width={24}
                height={24}
                fill={data.isLiked ? "#ff0000" : "#ffffff"}
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 8.05.77l3.1 2.93 2.15-3.09 1.32-1.45c.6-.54 1.42-.4 2.32.7l.66.45c.66.33 1.45.03 2.32-.66l-.66-.45c-.66-.33-1.42-.7-2.32-.7zM12 3.55c-3.87 0-7 3.13-7 7 0 3.87 3.13 7 7 7 0 2.87-2.13 5.5-5.47 6.14l.08.08c.74.74 1.98.75 2.69.28l.09-.09c.75-1.07 1.08-2.26 1.08-3.28 0-3.86-3.13-7-7-7z"
                />
              </svg>
              <span className="text-xs text-stone-700 like-count">
                {data.likeCount}
              </span>
            </div>

            <div className="flex items-center gap-2 text-sm text-stone-700">
              <svg
                width={18}
                height={18}
                fill="#fff"
                viewBox="0 0 24 24"
              >
                <path
                  d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Zm-1.09 5.95l-.78 2.86L9 20l-1.83-1.16L12 16.36l1.06 2.86l2.19-1.37L12 14.06l-.95 2.16l-.79-2.86L12 8.04l1.06-.92.78-2.86L12 5.18l-.78-.92ZM12 5.88l1.85 1.29L15 7l1.55-1.85L12 5.88l-1.85 1.29L9 7 7.45 7.55L12 5.88Z"
                />
              </svg>
              Comment
              <span className="text-xs text-stone-700 ml-1">
                {data.comments?.length || 0}
              </span>
            </div>

            <div className="flex items-center gap-2 text-sm text-stone-700" onClick={sharePost}>
              <svg
                width={18}
                height={18}
                fill="#fff"
                viewBox="0 0 24 24"
              >
                <path
                  d="M16.73 4.13c-.45-.66-1.03-.98-1.65-.98-1.29 0-2.18.67-2.73 1.39l-1.1 2.08c-.25.47-.25 1.23.25 1.7l1.26 2.23c.58.44 1.56.44 2.14 0l1.2-2.22c.53-.47.25-1.23-.25-1.7l-1.07-2.05zm-1.72 2.08l-.65 1.33c-.17.33-.51.66-.88.66-.36 0-.68-.3-.88-.66l-.65-1.32c-.17-.33-.17-.79 0-1.1l1.06-2.05c.22-.45.56-.75.97-.75.31 0 .66.1.89.28l1.03 1.97c.14.26.22.4.22.52v1.88l1.08.86c.1.1.2.2.3.3l.8 1.6c.1.26.07.53.02.75l-1.34 2.55c-.1.22-.25.48-.32.68l-1.56-1.25c-.12-.1-.12-.22 0-.32l1.26-2.25c.24-.43.5-.77.88-1.03l1.68-3.05c.12-.23.12-.45 0-.68zM7.05 14.05c-1.72 0-3.12.88-3.12 2.05 0 1.17.8 2.12 2.13 2.05l.96 1.83c.34.66.88 1.15 1.59 1.15s1.25.49 1.59 1.15l.96-1.83c1.33 0 2.13-.88 2.13-2.05 0-1.17-.8-2.05-3.13-2.05z"
                />
              </svg>
              Share
            </div>
          </div>
        </nav>

        {/* Post Content */}
        <div className="px-6 py-6">
          {/* Image */}
          {data.image && (
            <img
              src={data.image}
              alt={data.title}
              className="w-full h-[400px] object-cover rounded-lg mb-6"
            />
          )}

          {/* Description */}
          <div className="mb-6">
            <p className="text-lg text-stone-700 line-clamp-6">
              {data.description}
            </p>
          </div>

          {/* Meta info */}
          <div className="flex items-center gap-6 text-sm text-stone-700 mb-8">
            <div className="flex items-center gap-2">
              <svg width={16} height={16} fill="#6b7280" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2ZM12 20c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8Z" />
              </svg>
              {data.Author || "Unknown Author"}
            </div>
            <div className="flex items-center gap-2">
              <svg width={16} height={16} fill="#6b7280" viewBox="0 0 24 24">
                <path d="M12 3l5 5v6l-5 5v-11l-5-5v-6l5-5v-11l5 5V3Z" />
              </svg>
              {data.category || "Uncategorized"}
            </div>
          </div>

          {/* Comments Section */}
          <div className="border-t border-stone-200/70 pt-8">
            <h2 className="text-xl font-bold text-stone-900 mb-4">Comments</h2>

            {/* Comment Form */}
            <div className="mb-4 flex gap-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 bg-beige-50 border border-stone-200 rounded-lg px-4 py-2 text-stone-700 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <button
                onClick={addCommentHandler}
                className="bg-emerald-700 hover:bg-emerald-700 text-white rounded-lg px-5 py-2 text-sm font-medium transition-colors"
                disabled={!newComment.trim() || !user}
              >
                {user ? "Post" : "Login to comment"}
              </button>
            </div>

            {/* Comments List */}
            {data.comments && data.comments.length > 0 ? (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {data.comments.map((comment) => (
                  <div
                    key={comment.id}
                    className="flex items-start gap-3 p-3 bg-beige-50/60 rounded-lg"
                  >
                    <div className="w-8 h-8 rounded-full bg-beige-50 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs text-stone-700 font-medium">
                        {comment.author?.charAt(0) || "U"}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-stone-700 line-clamp-2">
                        {comment.text}
                      </p>
                      <p className="text-xs text-stone-600 mt-1">
                        {comment.author} • {new Date(
                          comment.createdAt
                        ).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-stone-600">
                No comments yet. Be the first to comment!
              </p>
            )}
          </div>

          <p className="mt-6 text-xs text-stone-600">
            Like counts and your liked status are saved to your Peerly account.
          </p>

          <div className="border-t border-stone-200/70 pt-8 mt-8">
            <Reviews id={id} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Details;