import express from "express";
import {
  browseDishes,
  getDishById,
} from "../controllers/marketplaceController.js";

const router = express.Router();

// Public routes
router.get("/dishes", browseDishes);
router.get("/dishes/:id", getDishById); 

export default router;
