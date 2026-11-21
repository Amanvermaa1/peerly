import {
  createDocument,
  getDocument,
  listDocuments,
  serverTimestamp,
  setDocument,
  updateDocument,
} from "../Services/Firestore.js";

const GROUPS = "groups";
const USERS = "users";
const MESSAGE_LIMIT = 2000;
const RATE_LIMIT_MS = 1000;
const lastSentAt = new Map();

export const CANONICAL_GROUPS = [
  {
    id: "web-development",
    name: "Web Development",
    description: "Frontend, backend and full-stack discussions.",
    icon: "🌐",
  },
  {
    id: "app-development",
    name: "App Development",
    description: "Mobile app building and release tips.",
    icon: "📱",
  },
  {
    id: "ar-vr",
    name: "AR VR",
    description: "Augmented and virtual reality projects.",
    icon: "🥽",
  },
  {
    id: "react-js",
    name: "React JS",
    description: "React patterns, state and tooling.",
    icon: "⚛️",
  },
  {
    id: "mern-stack",
    name: "MERN Stack",
    description: "MongoDB, Express, React and Node.",
    icon: "🧱",
  },
  {
    id: "block-chain",
    name: "Block Chain",
    description: "Web3, smart contracts and chains.",
    icon: "⛓️",
  },
  {
    id: "ai-ml-technology",
    name: "AI ML Technology",
    description: "Models, data and applied ML.",
    icon: "🤖",
  },
];

const canonicalById = (id) => CANONICAL_GROUPS.find((group) => group.id === id);

const readUser = async (uid) => (await getDocument(`${USERS}/${uid}`)) || {};

const isMember = (user, groupId) =>
  Array.isArray(user.groupIds) && user.groupIds.includes(groupId);

export const listGroups = async (req, res) => {
  try {
    const stored = await listDocuments(GROUPS, { max: 100 });
    const byId = new Map(stored.map((group) => [group._id, group]));
    const user = await readUser(req.user.uid);

    return res.status(200).json(
      CANONICAL_GROUPS.map((group) => {
        const saved = byId.get(group.id) || {};
        return {
          ...group,
          slug: group.id,
          memberCount: Number(saved.memberCount) || 0,
          joined: isMember(user, group.id),
        };
      })
    );
  } catch (error) {
    console.error("Error listing groups:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const joinGroup = async (req, res) => {
  try {
    const { id } = req.params;
    const group = canonicalById(id);
    if (!group) return res.status(404).json({ message: "Group not found" });

    const user = await readUser(req.user.uid);
    const groupIds = Array.isArray(user.groupIds) ? [...user.groupIds] : [];
    if (!groupIds.includes(id)) groupIds.push(id);
    await setDocument(USERS, req.user.uid, { groupIds });

    const saved = await getDocument(`${GROUPS}/${id}`);
    if (!saved) {
      await setDocument(
        GROUPS,
        id,
        {
          name: group.name,
          slug: id,
          description: group.description,
          icon: group.icon,
          memberCount: 1,
          createdAt: serverTimestamp(),
        },
        { merge: false }
      );
    } else if (!isMember(user, id)) {
      await updateDocument(GROUPS, id, {
        memberCount: Math.max(0, (Number(saved.memberCount) || 0) + 1),
      });
    }

    return res.status(200).json({ message: "Joined group", joined: true });
  } catch (error) {
    console.error("Error joining group:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const leaveGroup = async (req, res) => {
  try {
    const { id } = req.params;
    if (!canonicalById(id)) {
      return res.status(404).json({ message: "Group not found" });
    }

    const user = await readUser(req.user.uid);
    const groupIds = (Array.isArray(user.groupIds) ? user.groupIds : []).filter(
      (groupId) => groupId !== id
    );
    await setDocument(USERS, req.user.uid, { groupIds });

    if (isMember(user, id)) {
      const saved = await getDocument(`${GROUPS}/${id}`);
      if (saved) {
        await updateDocument(GROUPS, id, {
          memberCount: Math.max(0, (Number(saved.memberCount) || 0) - 1),
        });
      }
    }

    return res.status(200).json({ message: "Left group", joined: false });
  } catch (error) {
    console.error("Error leaving group:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getMembers = async (req, res) => {
  try {
    const { id } = req.params;
    if (!canonicalById(id)) {
      return res.status(404).json({ message: "Group not found" });
    }

    const members = await listDocuments(USERS, {
      where: [["groupIds", "array-contains", id]],
      max: 100,
    });
    return res.status(200).json(
      members.map((member) => ({
        uid: member._id,
        name: member.name || member.email || "Peerly member",
        profilephoto: member.profilephoto || member.photoURL || "",
      }))
    );
  } catch (error) {
    console.error("Error listing group members:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getMessages = async (req, res) => {
  try {
    const { id } = req.params;
    if (!canonicalById(id)) {
      return res.status(404).json({ message: "Group not found" });
    }
    const max = Math.min(Number(req.query.limit) || 50, 100);
    const messages = await listDocuments(`${GROUPS}/${id}/messages`, {
      orderBy: [["createdAt", "asc"]],
      max,
    });
    return res.status(200).json(messages);
  } catch (error) {
    console.error("Error listing messages:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
    if (!canonicalById(id)) {
      return res.status(404).json({ message: "Group not found" });
    }
    if (!text || text.length > MESSAGE_LIMIT) {
      return res
        .status(400)
        .json({ message: `Message must be 1-${MESSAGE_LIMIT} characters` });
    }

    const user = await readUser(req.user.uid);
    if (!isMember(user, id)) {
      return res.status(403).json({ message: "Join this group before posting" });
    }

    const now = Date.now();
    if (now - (lastSentAt.get(req.user.uid) || 0) < RATE_LIMIT_MS) {
      return res.status(429).json({ message: "Please slow down" });
    }
    lastSentAt.set(req.user.uid, now);

    const message = await createDocument(`${GROUPS}/${id}/messages`, {
      senderUid: req.user.uid,
      author: user.name || req.user.name || req.user.email || "Peerly member",
      profilephoto: user.profilephoto || user.photoURL || "",
      text,
    });
    return res.status(201).json(message);
  } catch (error) {
    console.error("Error sending message:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};
