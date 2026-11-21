import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { onSnapshot, orderBy, query } from "firebase/firestore";
import Sidebar from "./Sidebar";
import ChatFeed from "./ChatFeed";
import MessageInput from "./MessageInput";
import { getGroupMessagesRef } from "../../firebase/firebase";

const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(
  /\/$/,
  ""
);

function CommunityChat() {
  const [groups, setGroups] = useState([]);
  const [activeGroupId, setActiveGroupId] = useState("web-development");
  const [messages, setMessages] = useState([]);
  const [error, setError] = useState("");
  const [busyGroupId, setBusyGroupId] = useState("");
  const user = useSelector((state) => state.auth.user);
  const uid = user?.uid || user?.id;

  const activeGroup =
    groups.find((group) => group.id === activeGroupId) || {
      id: activeGroupId,
      name: "Group chat",
    };

  const loadGroups = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API_BASE}/api/groups`);
      setGroups(Array.isArray(data) ? data : []);
      setError("");
    } catch (loadError) {
      console.error("Group load failed:", loadError);
      setError("Could not load groups.");
    }
  }, []);

  useEffect(() => {
    if (!uid) {
      setGroups([]);
      setMessages([]);
      return;
    }
    loadGroups();
  }, [uid, loadGroups]);

  useEffect(() => {
    if (!uid || !activeGroupId) {
      setMessages([]);
      return undefined;
    }

    const messagesQuery = query(
      getGroupMessagesRef(activeGroupId),
      orderBy("createdAt")
    );
    return onSnapshot(
      messagesQuery,
      { serverTimestamps: "estimate" },
      (snapshot) => {
        setMessages(
          snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
              id: doc.id,
              uid: data.senderUid || data.uid,
              user: data.author || data.user || "Unknown user",
              text: data.text,
              profilephoto: data.profilephoto,
              timestamp: data.createdAt?.toLocaleString?.() || "",
            };
          })
        );
        setError("");
      },
      (snapshotError) => {
        console.error("Chat load failed:", snapshotError);
        setError("Could not load messages.");
      }
    );
  }, [uid, activeGroupId]);

  const toggleJoin = async (group) => {
    if (busyGroupId || !uid) return;
    setBusyGroupId(group.id);
    try {
      await axios.post(
        `${API_BASE}/api/groups/${group.id}/${group.joined ? "leave" : "join"}`
      );
      await loadGroups();
    } catch (toggleError) {
      console.error("Group membership update failed:", toggleError);
      setError("Could not update membership.");
    } finally {
      setBusyGroupId("");
    }
  };

  const sendMessage = async (text) => {
    if (!uid || !text?.trim()) return false;
    try {
      await axios.post(`${API_BASE}/api/groups/${activeGroupId}/messages`, {
        text: text.trim(),
      });
      return true;
    } catch (sendError) {
      console.error("Chat send failed:", sendError);
      setError(sendError.response?.data?.message || "Could not send message.");
      return false;
    }
  };

  return (
    <div>
      <div className="pt-[80px] flex h-screen bg-stone-50 text-secondary relative">
        <Sidebar
          groups={groups}
          activeGroupId={activeGroupId}
          setActiveGroupId={setActiveGroupId}
          onToggleJoin={toggleJoin}
          busyGroupId={busyGroupId}
        />

        <div className="flex flex-col flex-1 relative">
          {error && (
            <div className="px-4 py-2 text-xs text-rose-700 bg-rose-50 border-b border-rose-200">
              {error}
            </div>
          )}

          <ChatFeed chatHistory={messages} activeGroup={activeGroup.name} />

          <MessageInput addMessage={sendMessage} />
        </div>
      </div>
    </div>
  );
}

export default CommunityChat;
