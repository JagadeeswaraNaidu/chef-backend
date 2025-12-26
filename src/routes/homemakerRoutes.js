import express from "express";
import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import {
  createKitchenProfile,
  getKitchenProfile,
  updateKitchenProfile,
} from "../controllers/homemakerController.js";

const router = express.Router();

// Only homemakers allowed
router.post(
  "/profile",
  protect,
  allowRoles("homemaker"),
  createKitchenProfile
);

router.get(
  "/profile",
  protect,
  allowRoles("homemaker"),
  getKitchenProfile
);

router.put(
  "/profile",
  protect,
  allowRoles("homemaker"),
  updateKitchenProfile
);

export default router;
