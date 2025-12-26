import express from "express";
import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import {
  addDish,
  getMyDishes,
  updateDish,
  deleteDish,
} from "../controllers/dishController.js";

const router = express.Router();

// Only HomeMaker can manage dishes
router.post("/", protect, allowRoles("homemaker"), addDish);

router.get("/my", protect, allowRoles("homemaker"), getMyDishes);

router.put("/:id", protect, allowRoles("homemaker"), updateDish);

router.delete("/:id", protect, allowRoles("homemaker"), deleteDish);

export default router;
