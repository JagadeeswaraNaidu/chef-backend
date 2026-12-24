import express from "express";
import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import {
  placeOrder,
  getCustomerOrders,
  getHomeMakerOrders,
  getOrderById,
  cancelOrder,
  updateOrderStatus,
} from "../controllers/orderController.js";

const router = express.Router();

// Customer
router.post("/", protect, allowRoles("customer"), placeOrder);
router.get("/my", protect, allowRoles("customer"), getCustomerOrders);
router.put("/:id/cancel", protect, allowRoles("customer"), cancelOrder);
router.patch("/:id/cancel", protect, allowRoles("customer"), cancelOrder);

// HomeMaker
router.get("/homemaker", protect, allowRoles("homemaker"), getHomeMakerOrders);
router.put("/:id/status", protect, allowRoles("homemaker"), updateOrderStatus);
router.patch("/:id/status", protect, allowRoles("homemaker"), updateOrderStatus);

// Shared (participant check enforced inside controller)
router.get("/:id", protect, getOrderById);

export default router;
