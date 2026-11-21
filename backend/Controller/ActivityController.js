import {
  createDocument,
  deleteDocument,
  FieldValue,
  getDocument,
  listDocuments,
  setDocument,
  serverTimestamp,
  updateDocument,
} from "../Services/Firestore.js";

const MOVIES = "movies";

const countLikes = async (movieId) => {
  const likes = await listDocuments(`${MOVIES}/${movieId}/likes`);
  return likes.filter((like) => like.liked === true).length;
};

export const getLikeState = async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: "Please login." });

    const { id } = req.params;
    const movie = await getDocument(`${MOVIES}/${id}`);
    if (!movie) return res.status(404).json({ error: "Activity not found." });

    const [like, likeCount] = await Promise.all([
      getDocument(`${MOVIES}/${id}/likes/${uid}`),
      countLikes(id),
    ]);

    return res.status(200).json({ liked: like?.liked === true, likeCount });
  } catch (error) {
    console.error("Get Activity Like Error:", error);
    return res.status(500).json({ error: "Server error." });
  }
};

export const setLikeState = async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: "Please login." });

    const { liked } = req.body || {};
    if (typeof liked !== "boolean") {
      return res.status(400).json({ error: "liked must be a boolean." });
    }

    const { id } = req.params;
    const movie = await getDocument(`${MOVIES}/${id}`);
    if (!movie) return res.status(404).json({ error: "Activity not found." });

    const saved = await setDocument(`${MOVIES}/${id}/likes`, uid, {
      liked,
      updatedAt: serverTimestamp(),
    });
    const likeCount = await countLikes(id);
    await setDocument(MOVIES, id, { likeCount });

    return res.status(200).json({ liked: saved.liked, likeCount });
  } catch (error) {
    console.error("Set Activity Like Error:", error);
    return res.status(500).json({ error: "Server error." });
  }
};

const authorFrom = (req) => ({
  author: req.user?.name || req.user?.email || "Anonymous",
  authorUid: req.user.uid,
});

export const createActivity = async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: "Please login." });

    const { title, description, category, image, video } = req.body || {};
    if (!title?.trim() || !description?.trim() || !category?.trim()) {
      return res
        .status(400)
        .json({ error: "title, description and category are required." });
    }

    const activity = await createDocument(MOVIES, {
      title: title.trim(),
      Author: req.body.Author?.trim() || req.user.name || req.user.email || "Anonymous",
      description: description.trim(),
      category: category.trim(),
      image: image || "",
      video: video || "",
      rating: 0,
      rated: 0,
      likeCount: 0,
      comments: [],
      ...authorFrom(req),
    });

    return res.status(201).json(activity);
  } catch (error) {
    console.error("Create Activity Error:", error);
    return res.status(500).json({ error: "Server error." });
  }
};

export const addComment = async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: "Please login." });

    const { id } = req.params;
    const movie = await getDocument(`${MOVIES}/${id}`);
    if (!movie) return res.status(404).json({ error: "Activity not found." });

    const text = req.body?.text?.trim();
    if (!text) return res.status(400).json({ error: "text is required." });

    const comment = await createDocument(`${MOVIES}/${id}/comments`, {
      text,
      postId: id,
      ...authorFrom(req),
    });

    return res.status(201).json(comment);
  } catch (error) {
    console.error("Add Comment Error:", error);
    return res.status(500).json({ error: "Server error." });
  }
};

export const createReview = async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: "Please login." });

    const { id } = req.params;
    const movie = await getDocument(`${MOVIES}/${id}`);
    if (!movie) return res.status(404).json({ error: "Activity not found." });

    const rating = Number(req.body?.rating);
    const text = req.body?.text?.trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || !text) {
      return res
        .status(400)
        .json({ error: "rating must be 1-5 and text is required." });
    }

    const review = await createDocument(`${MOVIES}/${id}/reviews`, {
      rating,
      text,
      postId: id,
      likes: 0,
      ...authorFrom(req),
    });

    return res.status(201).json(review);
  } catch (error) {
    console.error("Create Review Error:", error);
    return res.status(500).json({ error: "Server error." });
  }
};

export const likeReview = async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: "Please login." });

    const { id, reviewId } = req.params;
    const review = await getDocument(`${MOVIES}/${id}/reviews/${reviewId}`);
    if (!review) return res.status(404).json({ error: "Review not found." });

    const updated = await updateDocument(`${MOVIES}/${id}/reviews`, reviewId, {
      likes: FieldValue.increment(1),
    });
    return res.status(200).json({ likes: updated.likes });
  } catch (error) {
    console.error("Like Review Error:", error);
    return res.status(500).json({ error: "Server error." });
  }
};

export const isReviewAuthor = (review, req) => {
  const uid = req.user?.uid;
  if (!uid) return false;
  return review.authorUid
    ? review.authorUid === uid
    : review.author === req.user.name || review.author === req.user.email;
};

export const deleteReview = async (req, res) => {
  try {
    const uid = req.user?.uid;
    if (!uid) return res.status(401).json({ error: "Please login." });

    const { id, reviewId } = req.params;
    const review = await getDocument(`${MOVIES}/${id}/reviews/${reviewId}`);
    if (!review) return res.status(404).json({ error: "Review not found." });

    if (!isReviewAuthor(review, req)) {
      return res.status(403).json({ error: "You can only delete your own reviews." });
    }

    await deleteDocument(`${MOVIES}/${id}/reviews`, reviewId);
    return res.status(200).json({ message: "Review deleted." });
  } catch (error) {
    console.error("Delete Review Error:", error);
    return res.status(500).json({ error: "Server error." });
  }
};
