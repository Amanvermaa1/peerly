import { getDocument, setDocument } from "../Services/Firestore.js";

function sanitizeUser(user) {
  const plain = { ...user };
  delete plain.password;
  delete plain.__v;
  return plain;
}

const handleGetUser = async (req, res) => {
  try {
    const user = await getDocument(`users/${req.user.uid}`);
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.status(200).json(user);
  } catch (error) {
    console.error("Error fetching user:", error.message);
    return res.status(500).json({ error: "Server error. Please try again later." });
  }
};

async function handleEditUser(req, res) {
  try {
    const { name, platforms } = req.body;
    const user = await getDocument(`users/${req.user.uid}`);
    if (!user) return res.status(404).json({ error: "User not found" });

    const patch = {};
    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ error: "Name cannot be empty" });
      }
      patch.name = String(name).trim();
    }

    if (platforms && typeof platforms === "object") {
      patch.platforms = { ...(user.platforms || {}) };
      for (const key of ["github", "leetcode", "codeforces", "geeksforgeeks"]) {
        if (Object.prototype.hasOwnProperty.call(platforms, key)) {
          const value = platforms[key];
          if (value !== undefined && value !== null) {
            patch.platforms[key] = String(value).trim();
          }
        }
      }
    }

    const updated = await setDocument("users", req.user.uid, patch);
    return res.status(200).json({
      message: "Profile updated successfully",
      user: sanitizeUser(updated),
    });
  } catch (error) {
    console.error("Error updating user:", error.message);
    return res.status(500).json({ error: "Server error. Please try again later." });
  }
}

export { handleGetUser, handleEditUser };
