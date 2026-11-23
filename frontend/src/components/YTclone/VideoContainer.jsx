import { useEffect, useState } from "react";
import VideoCard from "./VideoCard.jsx";
import axios from "axios";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { setHomeVideos } from "../../Features/Auth/storeSlices.js";

const YOUTUBE_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;
const hasYouTubeKey = () => Boolean(YOUTUBE_KEY) && !YOUTUBE_KEY.startsWith("your-");

// ISO 8601 durations: PT#H#M#S (any component may be missing).
const parseDuration = (duration = "") => {
  const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const hours = parseInt(match[1] || 0, 10);
  const minutes = parseInt(match[2] || 0, 10);
  const seconds = parseInt(match[3] || 0, 10);
  return hours * 3600 + minutes * 60 + seconds;
};

const VideoContainer = () => {
  const { video, category } = useSelector((store) => store.app);
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchVideosByCategory = async () => {
      if (!hasYouTubeKey()) {
        setLoading(false);
        setError("YouTube API key not configured.");
        dispatch(setHomeVideos([]));
        return;
      }

      setLoading(true);
      setError(null);
      try {
        // Search videos
        const searchRes = await axios.get(
          "https://youtube.googleapis.com/youtube/v3/search",
          {
            params: {
              part: "snippet",
              type: "video",
              maxResults: 25,
              q: category,
              key: YOUTUBE_KEY,
            },
            headers: { Authorization: null },
          }
        );

        const videoIds = (searchRes.data?.items || [])
          .map((item) => item.id?.videoId)
          .filter(Boolean)
          .join(",");

        if (!videoIds) {
          dispatch(setHomeVideos([]));
          return;
        }

        // Fetch video details (duration)
        const detailsRes = await axios.get(
          "https://youtube.googleapis.com/youtube/v3/videos",
          {
            params: {
              part: "snippet,contentDetails",
              id: videoIds,
              key: YOUTUBE_KEY,
            },
            headers: { Authorization: null },
          }
        );

        // Keep only videos at least one minute long.
        const longVideos = (detailsRes.data?.items || []).filter(
          (item) => parseDuration(item.contentDetails?.duration) >= 60
        );

        dispatch(setHomeVideos(longVideos));
      } catch (err) {
        console.error("Error fetching videos:", err.response?.data || err.message);
        setError("Couldn't load videos. Please try again.");
        dispatch(setHomeVideos([]));
      } finally {
        setLoading(false);
      }
    };

    fetchVideosByCategory();
  }, [category, dispatch]);

  const videos = Array.isArray(video) ? video : [];

  return (
    <div className="grid gap-6 p-4 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-4">
      {loading && (
        <p className="col-span-full text-center text-sm text-stone-700 animate-pulse">
          Loading videos…
        </p>
      )}
      {!loading && error && (
        <p className="col-span-full text-center text-sm text-rose-600">{error}</p>
      )}
      {!loading && !error && videos.length === 0 && (
        <p className="col-span-full text-center text-sm text-stone-700">
          No long-form videos found for “{category}”.
        </p>
      )}
      {!loading &&
        !error &&
        videos.map((item) => (
          <Link to={`/watch?v=${item.id}`} key={item.id}>
            <div className="bg-beige-50/80 backdrop-blur border border-stone-200 rounded-xl overflow-hidden hover:border-stone-200 transition duration-300">
              <VideoCard item={item} />
            </div>
          </Link>
        ))}
    </div>
  );
};

export default VideoContainer;
