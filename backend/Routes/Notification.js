import express from "express";
import { authenticateToken } from "../Middlewares/Auth.js";
import { deleteToken, saveToken } from "../Controller/PushController.js";

const router = express.Router();

router.post("/token", authenticateToken, saveToken);
router.delete("/token", authenticateToken, deleteToken);

export default router;
