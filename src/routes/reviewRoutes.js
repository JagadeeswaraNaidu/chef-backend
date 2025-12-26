import express from "express";
import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import {
  addReview,
  getHomeMakerReviews,
} from "../controllers/reviewController.js";

const router = express.Router();

// Customer adds review
router.post(
  "/",
  protect,
  allowRoles("customer"),
  addReview
);

// Public - view homemaker reviews
router.get(
  "/homemaker/:homemakerId",
  getHomeMakerReviews
);

export default router;
