import axios from "axios";
import { useCallback, useEffect, useState } from "react";

const VideoCard = ({ item }) => {
  const [ytIcon, setYtIcon] = useState("");
  const [channelTitle, setChannelTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const snippet = item?.snippet || {};
  const thumbnails = snippet.thumbnails || {};
  const thumbnail =
    thumbnails.medium?.url || thumbnails.high?.url || thumbnails.default?.url;

  const getChannelDetail = useCallback(async () => {
    if (!snippet.channelId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(false);
    try {
      const res = await axios.get(
        "https://youtube.googleapis.com/youtube/v3/channels",
        {
          params: {
            part: "snippet",
            id: snippet.channelId,
            key: import.meta.env.VITE_YOUTUBE_API_KEY,
          },
          headers: { Authorization: null },
        }
      );
      const channel = res?.data?.items?.[0];
      if (!channel) {
        setError(true);
        return;
      }
      setChannelTitle(channel.snippet?.title || "");
      setYtIcon(
        channel.snippet?.thumbnails?.high?.url ||
        channel.snippet?.thumbnails?.medium?.url ||
        channel.snippet?.thumbnails?.default?.url ||
        ""
      );
    } catch (error) {
      console.error("Channel fetch error:", error);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [snippet.channelId]);

  useEffect(() => {
    getChannelDetail();
  }, [getChannelDetail]);

  return (
    <div className="w-full bg-beige-50/80 backdrop-blur border border-stone-200 rounded-xl overflow-hidden transition hover:border-stone-200">
      {thumbnail ? (
        <img src={thumbnail} alt={snippet.title || "Video thumbnail"} className="w-full aspect-video object-cover" />
      ) : (
        <div className="w-full aspect-video bg-beige-50 flex items-center justify-center text-xs text-stone-600">
          No thumbnail
        </div>
      )}

      <div className="p-3 space-y-3">
        <div className="flex items-center gap-3">
          {ytIcon ? (
            <img src={ytIcon} alt={channelTitle || "channel"} className="h-8 w-8 rounded-full object-cover border border-stone-200" />
          ) : (
            <div className="h-8 w-8 rounded-full bg-beige-50 border border-stone-200" />
          )}
          <p className="text-sm text-stone-700 line-clamp-1">
            {loading ? "Loading channel…" : error ? "Channel unavailable" : channelTitle || "Unknown channel"}
          </p>
        </div>

        <h3 className="text-sm font-semibold text-stone-700 leading-snug line-clamp-2">
          {snippet.title || "Untitled video"}
        </h3>
      </div>
    </div>
  );
};

export default VideoCard;
