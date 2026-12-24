import express from "express";
import protect from "../middleware/authMiddleware.js";
import allowRoles from "../middleware/roleMiddleware.js";
import {
  getEarningsSummary,
  getEarningsTransactions,
  requestPayout,
} from "../controllers/earningsController.js";

const router = express.Router();

router.get("/summary", protect, allowRoles("homemaker", "driver"), getEarningsSummary);
router.get("/transactions", protect, allowRoles("homemaker", "driver"), getEarningsTransactions);
router.post("/payout", protect, allowRoles("homemaker", "driver"), requestPayout);

export default router;
