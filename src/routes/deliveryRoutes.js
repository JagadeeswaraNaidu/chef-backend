import express from "express";
import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import {
  getAvailableDeliveries,
  acceptDelivery,
  updateDeliveryStatus,
  myDeliveries,
} from "../controllers/deliveryController.js";

const router = express.Router();

// Driver only routes
router.get(
  "/available",
  protect,
  allowRoles("driver"),
  getAvailableDeliveries
);

router.put(
  "/accept/:id",
  protect,
  allowRoles("driver"),
  acceptDelivery
);

router.put(
  "/status/:id",
  protect,
  allowRoles("driver"),
  updateDeliveryStatus
);

router.get(
  "/my",
  protect,
  allowRoles("driver"),
  myDeliveries
);

export default router;
