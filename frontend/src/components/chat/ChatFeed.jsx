import { useSelector } from "react-redux";
import { Link } from "react-router-dom";

const ChatFeed = ({ chatHistory = [], activeGroup }) => {
    const { user } = useSelector((state) => state.auth);
    const messages = Array.isArray(chatHistory) ? chatHistory : [];

    if (!user) {
        return (
            <div className="bg-stone-300 flex-1 p-6 overflow-y-auto text-secondary">
                <h2 className="text-xl font-bold text-stone-900 mb-4">
                    {activeGroup} Chat
                </h2>
                <div className="h-full flex flex-col items-center justify-center text-center gap-4">
                    <p className="text-lg font-semibold text-stone-900">
                        Please log in to view community chat.
                    </p>
                    <Link
                        to="/login"
                        className="px-5 py-2 rounded-lg bg-amber-600 text-white font-medium hover:bg-amber-600"
                    >
                        Go to Login
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-stone-300 flex-1 p-6 overflow-y-auto text-secondary">
            <h2 className="text-xl font-bold text-stone-900 mb-4">
                {activeGroup} Chat
            </h2>
            {messages.length === 0 ? (
                <div className="text-center text-2xl font-bold flex items-center justify-center h-[60%]">
                    <div>No messages in {activeGroup} yet.</div>
                </div>
            ) : (
                messages.map((msg, index) => {
                    const isOwnMessage =
                        msg?.uid && msg.uid === (user?.uid || user?.id);
                    const author = msg?.user || "Unknown user";
                    const photo = msg?.profilephoto;
                    return (
                        <div
                            key={msg?.id || `${msg?.timestamp || "message"}-${index}`}
                            className={`bg-beige-50 mb-4 p-3 rounded-lg max-w-xs ${
                                isOwnMessage
                                    ? "ml-auto bg-stone-200 text-stone-900 text-right"
                                    : "bg-muted text-secondary"
                            }`}
                        >
                            <div className="flex gap-2 items-center">
                                {photo ? (
                                    <img
                                        className="h-[40px] w-[40px] rounded-full object-cover"
                                        src={photo}
                                        alt={`${author}'s avatar`}
                                    />
                                ) : (
                                    <div className="h-[40px] w-[40px] rounded-full bg-amber-600 flex items-center justify-center text-white font-semibold">
                                        {author.charAt(0).toUpperCase()}
                                    </div>
                                )}
                                <p className="font-semibold text-stone-900">{author}</p>
                            </div>
                            <p className="font-semibold text-stone-900">{msg?.text}</p>
                            <p className="text-xs text-stone-900">{msg?.timestamp}</p>
                        </div>
                    );
                })
            )}
        </div>
    );
};

export default ChatFeed;
