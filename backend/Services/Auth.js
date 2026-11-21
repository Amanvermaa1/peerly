import jwt from "jsonwebtoken";
import dotenv from "dotenv";

dotenv.config();

function getSecret() {
  const secret = process.env.ACCESS_TOKEN_SECRET_CODE;
  if (!secret) {
    throw new Error(
      "ACCESS_TOKEN_SECRET_CODE is not configured. Add it to backend/.env."
    );
  }
  return secret;
}

export function setUser(user) {
  return jwt.sign(
    { id: user._id, email: user.email },
    getSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
  );
}

export function getUser(token) {
  if (!token) return null;
  try {
    return jwt.verify(token, getSecret());
  } catch (error) {
    return null;
  }
}
