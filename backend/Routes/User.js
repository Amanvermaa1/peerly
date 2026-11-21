import express from "express";
import { handleEditUser, handleGetUser } from "../Controller/UserController.js";
import { authenticateToken } from "../Middlewares/Auth.js";
const router = express.Router();

router.get("/", authenticateToken, handleGetUser);
router.put("/edit", authenticateToken, handleEditUser);

export default router;
