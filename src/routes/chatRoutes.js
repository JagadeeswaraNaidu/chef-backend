import express from "express";
import protect from "../middleware/authMiddleware.js";
import { getOrderMessages, sendOrderMessage } from "../controllers/chatController.js";

const router = express.Router();

router.get("/:orderId", protect, getOrderMessages);
router.post("/:orderId", protect, sendOrderMessage);

export default router;
