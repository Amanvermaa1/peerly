import { getUser } from "../Services/Auth.js";

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : authHeader && authHeader.split(" ")[1];

  if (!token) return res.status(401).json({ message: "Please login" });

  const user = getUser(token);
  if (!user) return res.status(403).json({ message: "Invalid or expired token" });

  req.user = user;
  return next();
};

export { authenticateToken };
