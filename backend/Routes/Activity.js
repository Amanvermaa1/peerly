import express from "express";
import { authenticateToken } from "../Middlewares/Auth.js";
import {
  addComment,
  createActivity,
  createReview,
  deleteReview,
  getLikeState,
  likeReview,
  setLikeState,
} from "../Controller/ActivityController.js";

const router = express.Router();

router.use(authenticateToken);

router.post("/", createActivity);
router.get("/:id/like", getLikeState);
router.post("/:id/like", setLikeState);
router.post("/:id/comments", addComment);
router.post("/:id/reviews", createReview);
router.post("/:id/reviews/:reviewId/like", likeReview);
router.delete("/:id/reviews/:reviewId", deleteReview);

export default router;
