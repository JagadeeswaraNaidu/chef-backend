import Wallet from "../models/Wallet.js";
import Payout from "../models/Payout.js";

// Get wallet
export const getWallet = async (req, res) => {
  try {
    let wallet = await Wallet.findOne({ user: req.user._id });

    if (!wallet) {
      wallet = await Wallet.create({ user: req.user._id });
    }

    res.json({
      success: true,
      wallet,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Request payout
export const requestPayout = async (req, res) => {
  try {
    const { amount } = req.body;

    const wallet = await Wallet.findOne({ user: req.user._id });

    if (!wallet || wallet.balance < amount) {
      return res.status(400).json({
        success: false,
        message: "Insufficient balance",
      });
    }

    wallet.balance -= amount;
    await wallet.save();

    const payout = await Payout.create({
      user: req.user._id,
      amount,
    });

    res.json({
      success: true,
      message: "Payout requested",
      payout,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
