import Wallet from "../models/Wallet.js";

export const creditWallet = async (userId, amount) => {
  const numericAmount = Number(amount);
  if (!userId || !Number.isFinite(numericAmount) || numericAmount <= 0) {
    return null;
  }

  const wallet = await Wallet.findOneAndUpdate(
    { user: userId },
    {
      $inc: {
        balance: numericAmount,
        totalEarned: numericAmount,
      },
    },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );

  return wallet;
};
