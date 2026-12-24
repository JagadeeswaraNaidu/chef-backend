import express from "express";
import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import {
  addReview,
  getMyReviews,
  getHomeMakerReviews,
  getOrderReview,
} from "../controllers/reviewController.js";

const router = express.Router();

router.post("/", protect, allowRoles("customer"), addReview);
router.get("/my", protect, allowRoles("homemaker"), getMyReviews);
router.get("/order/:orderId", protect, getOrderReview);
router.get("/homemaker/:homemakerId", getHomeMakerReviews);

export default router;
