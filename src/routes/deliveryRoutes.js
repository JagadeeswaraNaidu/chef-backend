import express from "express";
import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import {
  getAvailableDeliveries,
  getDeliveryById,
  acceptDelivery,
  updateDeliveryStatus,
  myDeliveries,
  getDriverStats,
} from "../controllers/deliveryController.js";

const router = express.Router();

router.get("/available", protect, allowRoles("driver"), getAvailableDeliveries);
router.get("/my", protect, allowRoles("driver"), myDeliveries);
router.get("/stats", protect, allowRoles("driver"), getDriverStats);
router.get("/:id", protect, allowRoles("driver"), getDeliveryById);
router.put("/accept/:id", protect, allowRoles("driver"), acceptDelivery);
router.put("/status/:id", protect, allowRoles("driver"), updateDeliveryStatus);
router.patch("/status/:id", protect, allowRoles("driver"), updateDeliveryStatus);

export default router;
