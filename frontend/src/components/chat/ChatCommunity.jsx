import { useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import ChatFeed from "./ChatFeed";
import MessageInput from "./MessageInput";

const STORAGE_KEY = "chatMessages";

const loadStoredMessages = () => {
    try {
        const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
            return {};
        }
        return Object.fromEntries(
            Object.entries(parsed).filter(([, value]) => Array.isArray(value))
        );
    } catch {
        // Corrupt or unavailable storage should never break the chat UI.
        return {};
    }
};

function CommunityChat() {
    const [activeGroup, setActiveGroup] = useState("Web Development");
    const [messages, setMessages] = useState({}); // messages per group

    // Local preview only: load stored messages safely.
    useEffect(() => {
        setMessages(loadStoredMessages());
    }, []);

    const addMessage = (newMessage) => {
        if (!newMessage || !activeGroup) return;
        setMessages((prev) => {
            const updatedMessages = {
                ...prev,
                [activeGroup]: [
                    ...(Array.isArray(prev[activeGroup]) ? prev[activeGroup] : []),
                    newMessage,
                ],
            };
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedMessages));
            } catch {
                // Storage may be full/disabled; keep the in-memory preview.
            }
            return updatedMessages;
        });
    };

    return (
        <div>
            <div className="pt-[80px] flex h-screen bg-stone-50 text-secondary relative">
                <Sidebar
                    setActiveGroup={setActiveGroup}
                    activeGroup={activeGroup}
                />

                <div className="flex flex-col flex-1 relative">
                    <div className="px-4 py-2 text-xs text-yellow-300 bg-yellow-500/10 border-b border-yellow-500/30">
                        Preview Mode — messages are saved only in this browser,
                        not shared with other users yet.
                    </div>

                    <ChatFeed
                        chatHistory={messages[activeGroup] || []}
                        activeGroup={activeGroup}
                    />

                    <div className="absolute bottom-20 right-6 text-xs text-stone-700 bg-beige-50/90 px-3 py-1 rounded-full border border-stone-200 pointer-events-none">
                        Preview Mode · local only
                    </div>

                    <MessageInput addMessage={addMessage} />
                </div>
            </div>
        </div>
    );
}

export default CommunityChat;
