import Wallet from "../models/Wallet.js";
import Payout from "../models/Payout.js";
import { createNotification } from "../utils/notify.js";

const MIN_PAYOUT = 50;

// Get wallet and payouts
export const getWallet = async (req, res) => {
  try {
    let wallet = await Wallet.findOne({ user: req.user._id });

    if (!wallet) {
      wallet = await Wallet.create({ user: req.user._id });
    }

    const payouts = await Payout.find({ user: req.user._id }).sort({ createdAt: -1 });

    res.json({
      success: true,
      wallet,
      payouts,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Request payout (atomic balance check, prevents negative/zero payouts)
export const requestPayout = async (req, res) => {
  try {
    let wallet = await Wallet.findOne({ user: req.user._id });
    if (!wallet) {
      wallet = await Wallet.create({ user: req.user._id });
    }

    const requestedAmount =
      req.body?.amount !== undefined ? Number(req.body.amount) : Number(wallet.balance);

    if (!Number.isFinite(requestedAmount) || requestedAmount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Payout amount must be a positive number",
      });
    }

    if (requestedAmount < MIN_PAYOUT) {
      return res.status(400).json({
        success: false,
        message: `Minimum payout amount is ₹${MIN_PAYOUT}`,
      });
    }

    const updatedWallet = await Wallet.findOneAndUpdate(
      { user: req.user._id, balance: { $gte: requestedAmount } },
      { $inc: { balance: -requestedAmount } },
      { new: true }
    );

    if (!updatedWallet) {
      return res.status(400).json({
        success: false,
        message: "Insufficient balance",
      });
    }

    const payout = await Payout.create({
      user: req.user._id,
      amount: Number(requestedAmount.toFixed(2)),
      status: "requested",
    });

    await createNotification({
      user: req.user._id,
      type: "payout",
      title: "Payout Requested",
      message: `Your payout request of ₹${payout.amount.toFixed(2)} has been submitted.`,
      link: req.user.role === "driver" ? "/driver/earnings" : "/homemaker/earnings",
    });

    res.json({
      success: true,
      message: "Payout requested successfully",
      payout,
      wallet: updatedWallet,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
