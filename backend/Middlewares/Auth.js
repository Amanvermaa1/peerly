import { resolveUser } from "../Services/Auth.js";
import { createAuthMiddleware } from "./AuthCore.js";

const authenticateToken = createAuthMiddleware(resolveUser);

export { authenticateToken };
