import express from "express";
import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import {
  placeOrder,
  getCustomerOrders,
  getHomeMakerOrders,
  updateOrderStatus,
} from "../controllers/orderController.js";

const router = express.Router();

// Customer
router.post("/", protect, allowRoles("customer"), placeOrder);
router.get("/my", protect, allowRoles("customer"), getCustomerOrders);

// HomeMaker
router.get("/homemaker", protect, allowRoles("homemaker"), getHomeMakerOrders);
router.put("/:id/status", protect, allowRoles("homemaker"), updateOrderStatus);

export default router;
