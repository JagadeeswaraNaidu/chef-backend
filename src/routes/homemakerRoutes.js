import express from "express";
import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import {
  getAllHomeMakers,
  createKitchenProfile,
  getKitchenProfile,
  updateKitchenProfile,
  getMySchedule,
  updateKitchenSchedule,
  getKitchenSchedule,
  getHomeMakerStats,
} from "../controllers/homemakerController.js";

const router = express.Router();

// Public routes
router.get("/", getAllHomeMakers);
router.get("/:homemakerId/schedule", getKitchenSchedule);

// HomeMaker protected routes
router.get("/stats", protect, allowRoles("homemaker"), getHomeMakerStats);
router.get("/schedule", protect, allowRoles("homemaker"), getMySchedule);
router.put("/schedule", protect, allowRoles("homemaker"), updateKitchenSchedule);

router.post("/profile", protect, allowRoles("homemaker"), createKitchenProfile);
router.get("/profile", protect, allowRoles("homemaker"), getKitchenProfile);
router.put("/profile", protect, allowRoles("homemaker"), updateKitchenProfile);

export default router;
