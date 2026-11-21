import { useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";

const MessageInput = ({ addMessage }) => {
    const [message, setMessage] = useState("");
    const user = useSelector((state) => state.auth.user);

    const handleSend = () => {
        const text = message.trim();
        if (!text || !user || typeof addMessage !== "function") return;

        addMessage({
            user: user.name || user.email || "Anonymous",
            text,
            timestamp: new Date().toLocaleString(),
            profilephoto: user.profilePic?.url || user.photoURL || "",
        });
        setMessage("");
    };

    const handleKeyDown = (event) => {
        if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            handleSend();
        }
    };

    if (!user) {
        return (
            <div className="flex items-center justify-center gap-3 p-4 bg-muted border-t border-muted text-stone-900">
                <span className="text-sm">Log in to send messages.</span>
                <Link
                    to="/login"
                    className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-600"
                >
                    Login
                </Link>
            </div>
        );
    }

    return (
        <div className="flex items-center p-4 bg-muted border-t border-muted gap-1">
            <input
                type="text"
                className="flex-1 p-3 rounded-lg bg-beige-50 text-stone-900 placeholder-secondary focus:outline-none"
                placeholder="Type a message..."
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={handleKeyDown}
            />
            <button
                onClick={handleSend}
                disabled={!message.trim()}
                className="px-4 py-2 bg-amber-600 text-white rounded-lg hover:bg-amber-600 transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
                Send
            </button>
        </div>
    );
};

export default MessageInput;
