import { useCallback, useEffect, useState, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";

const YT_api = import.meta.env.VITE_YOUTUBE_API_KEY;

const Watch = () => {
  const [videoInfo, setVideoInfo] = useState(null);
  const [videoLoading, setVideoLoading] = useState(true);
  const [videoError, setVideoError] = useState(null);
  const [messages, setMessages] = useState([
    {
      role: "bot",
      text: "🎬 Watching a video? I’m here as your study buddy! I can summarize, explain, or share related info. Keep it short or ask for details — your call!",
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  const [searchParam] = useSearchParams();
  const navigate = useNavigate();
  const videoID = searchParam.get("v");

  // Fetch video info. The global axios Authorization header must not leak to YouTube.
  const fetchDataByYoutubeID = useCallback(async () => {
    if (!videoID) {
      setVideoError("No video selected.");
      setVideoLoading(false);
      return;
    }
    setVideoLoading(true);
    setVideoError(null);
    try {
      const res = await axios.get(
        "https://youtube.googleapis.com/youtube/v3/videos",
        {
          params: {
            part: "snippet,contentDetails,statistics",
            id: videoID,
            key: YT_api,
          },
          headers: { Authorization: null },
        }
      );
      setVideoInfo(res.data?.items?.[0] || null);
    } catch (error) {
      console.error("YouTube API Error:", error);
      setVideoError("Could not load video details.");
      setVideoInfo(null);
    } finally {
      setVideoLoading(false);
    }
  }, [videoID]);

  useEffect(() => {
    fetchDataByYoutubeID();
  }, [fetchDataByYoutubeID]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const question = input.trim();
    setMessages((prev) => [...prev, { role: "user", text: question }]);
    setInput("");
    setLoading(true);

    try {
      // The Gemini key stays on the backend; call our own AI agent route.
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/aiagent`, {
        question,
      });
      const botReply = res?.data?.aiResponse || "⚠️ Sorry, I couldn't get a response.";
      setMessages((prev) => [...prev, { role: "bot", text: botReply }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          text: err?.response?.status === 401
            ? "🔒 Please sign in to use the AI study guide."
            : "❌ Something went wrong. Try again later.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const thumbnail =
    videoInfo?.snippet?.thumbnails?.high?.url ||
    videoInfo?.snippet?.thumbnails?.medium?.url ||
    videoInfo?.snippet?.thumbnails?.default?.url;

  return (
    <>
      <button
        onClick={() => navigate(-1)}
        className="fixed top-20 left-4 lg:left-[272px] z-40 bg-beige-50/90 border border-stone-200 text-stone-700 px-4 py-2 rounded-lg shadow-sm backdrop-blur hover:bg-stone-100 transition"
      >
        ← Back
      </button>
      <div className="bg-stone-50 text-stone-700 min-h-screen px-4 md:px-8 pt-20">
        <div className="flex flex-col md:flex-row gap-6 mt-6">
          <div className="flex-1 md:w-2/3">
            {videoID ? (
              <iframe
                className="w-full aspect-video rounded-xl shadow-lg border border-stone-200"
                src={`https://www.youtube.com/embed/${encodeURIComponent(videoID)}`}
                title={videoInfo?.snippet?.title || "YouTube video player"}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <div className="w-full aspect-video rounded-xl border border-stone-200 flex items-center justify-center text-stone-700">
                No video selected
              </div>
            )}

            {videoLoading && (
              <p className="mt-6 text-sm text-stone-700 animate-pulse">Loading video details…</p>
            )}
            {videoError && !videoLoading && (
              <p className="mt-6 text-sm text-rose-600">{videoError}</p>
            )}
            {!videoLoading && !videoError && !videoInfo && (
              <p className="mt-6 text-sm text-stone-700">No details available for this video.</p>
            )}

            {videoInfo && (
              <div className="mt-6 p-5 bg-beige-50/80 backdrop-blur rounded-xl border border-stone-200">
                <h1 className="text-xl md:text-2xl font-bold text-stone-900">
                  {videoInfo.snippet?.title || "Untitled video"}
                </h1>
                <div className="flex items-center mt-4">
                  {thumbnail && (
                    <img
                      src={thumbnail}
                      alt="channel thumbnail"
                      className="rounded-full h-12 w-12 border border-stone-200 object-cover"
                    />
                  )}
                  <div className="ml-4">
                    <p className="font-semibold">{videoInfo.snippet?.channelTitle || "Unknown channel"}</p>
                    <p className="text-sm text-stone-700">Subscribe • Like • Share</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="md:w-1/3 w-full bg-beige-50/80 backdrop-blur border border-stone-200 rounded-xl flex flex-col h-[80vh]">
            <div className="p-4 border-b border-stone-200">
              <h2 className="text-lg font-semibold">AI Study Guide 📘</h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl max-w-[80%] text-sm leading-relaxed ${
                    msg.role === "user"
                      ? "bg-emerald-700 text-white ml-auto"
                      : "bg-beige-50 text-stone-700"
                  }`}
                >
                  {msg.text}
                </div>
              ))}

              {loading && (
                <div className="bg-beige-50 p-3 rounded-xl text-stone-700 text-sm italic">Typing…</div>
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="p-3 border-t border-stone-200 flex gap-2">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask about this video…"
                rows={1}
                className="flex-1 resize-none bg-beige-50 text-stone-700 rounded-lg px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <button
                onClick={handleSend}
                disabled={loading || !input.trim()}
                className="bg-emerald-700 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
              >
                Send
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Watch;
