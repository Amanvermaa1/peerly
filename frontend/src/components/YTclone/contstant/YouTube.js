// API key is injected via Vite env — never hardcode credentials in source.
export const API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY;

export const YouTube_Videos = `https://youtube.googleapis.com/youtube/v3/videos?part=snippet%2CcontentDetails%2Cstatistics&chart=mostPopular&maxResults=100&regionCode=IN&key=${API_KEY}`;

export const channel = `https://youtube.googleapis.com/youtube/v3/channels?part=snippet%2CcontentDetails%2Cstatistics&id=UC5c9VlYTSvBSCaoMu_GI6gQ&key=${API_KEY}`;
