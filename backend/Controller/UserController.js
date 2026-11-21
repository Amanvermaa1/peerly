import bcrypt from "bcrypt";
import { setUser } from "../Services/Auth.js";
import User from "../Model/User.js";

function sanitizeUser(user) {
  const plain = typeof user.toObject === "function" ? user.toObject() : { ...user };
  delete plain.password;
  delete plain.__v;
  return plain;
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ""));
}

async function handleSignUp(req, res) {
  try {
    const { name, email, password } = req.body;

    if (!name || !validateEmail(email) || !password || password.length < 6) {
      return res.status(400).json({
        error: "Name, a valid email and a password of at least 6 characters are required",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    return res.status(201).json({
      message: "Account created successfully",
      user: sanitizeUser(newUser),
      token: setUser(newUser),
    });
  } catch (error) {
    console.error("Error during signup:", error.message);
    return res.status(500).json({ error: "Server error. Please try again later." });
  }
}

async function handleLogin(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }

    const user = await User.findOne({ email: String(email).toLowerCase().trim() });
    if (!user) return res.status(400).json({ error: "Invalid credentials" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(400).json({ error: "Invalid credentials" });

    return res.status(200).json({
      user: sanitizeUser(user),
      token: setUser(user),
    });
  } catch (error) {
    console.error("Error during login:", error.message);
    return res.status(500).json({ error: "Server error. Please try again later." });
  }
}

const handleGetUser = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");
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
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (name !== undefined) {
      if (!String(name).trim()) {
        return res.status(400).json({ error: "Name cannot be empty" });
      }
      user.name = String(name).trim();
    }

    if (platforms && typeof platforms === "object") {
      for (const key of ["github", "leetcode", "codeforces", "geeksforgeeks"]) {
        if (Object.prototype.hasOwnProperty.call(platforms, key)) {
          const value = platforms[key];
          if (value !== undefined && value !== null) {
            user.platforms[key] = String(value).trim();
          }
        }
      }
    }

    await user.save();
    return res.status(200).json({
      message: "Profile updated successfully",
      user: sanitizeUser(user),
    });
  } catch (error) {
    console.error("Error updating user:", error.message);
    return res.status(500).json({ error: "Server error. Please try again later." });
  }
}

export { handleSignUp, handleLogin, handleGetUser, handleEditUser };
