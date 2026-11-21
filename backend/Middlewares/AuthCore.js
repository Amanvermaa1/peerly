/** Extract a token from the Authorization header without touching Firebase. */
export const extractToken = (headers = {}) => {
  const authHeader = headers.authorization;
  if (!authHeader) return null;

  if (authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim() || null;
  }

  return authHeader.split(" ")[1]?.trim() || null;
};

/** Build the auth middleware with an injected resolver so it can be tested offline. */
export const createAuthMiddleware = (resolveUser) => async (req, res, next) => {
  const token = extractToken(req.headers);
  if (!token) return res.status(401).json({ message: "Please login" });

  try {
    const user = await resolveUser(token);
    if (!user) {
      return res.status(403).json({ message: "Invalid or expired token" });
    }

    req.user = user;
    return next();
  } catch (error) {
    console.error("Authentication failed:", error.message);
    return res.status(403).json({ message: "Invalid or expired token" });
  }
};
