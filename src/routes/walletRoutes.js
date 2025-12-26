import express from "express";
import protect from "../middleware/authMiddleware.js";
import { getWallet, requestPayout } from "../controllers/walletController.js";

const router = express.Router();

router.get("/", protect, getWallet);
router.post("/payout", protect, requestPayout);

export default router;
