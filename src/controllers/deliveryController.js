import Delivery from "../models/Delivery.js";
import Wallet from "../models/Wallet.js";

const creditWallet = async (userId, amount) => {
  let wallet = await Wallet.findOne({ user: userId });

  if (!wallet) {
    wallet = await Wallet.create({ user: userId });
  }

  wallet.balance += amount;
  wallet.totalEarned += amount;
  await wallet.save();
};


// Get available deliveries (Driver)
export const getAvailableDeliveries = async (req, res) => {
  try {
    const deliveries = await Delivery.find({ status: "available" })
      .populate("order");

    res.json({
      success: true,
      deliveries,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Accept delivery
export const acceptDelivery = async (req, res) => {
  try {
    const delivery = await Delivery.findOneAndUpdate(
      { _id: req.params.id, status: "available" },
      { driver: req.user._id, status: "accepted" },
      { new: true }
    );

    if (!delivery) {
      return res.status(400).json({
        success: false,
        message: "Delivery not available",
      });
    }

    res.json({
      success: true,
      message: "Delivery accepted",
      delivery,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update delivery status
export const updateDeliveryStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const delivery = await Delivery.findOneAndUpdate(
      { _id: req.params.id, driver: req.user._id },
      { status },
      { new: true }
    );

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: "Delivery not found",
      });
    }

    // Credit driver when delivery completed
    if (status === "delivered") {
      await creditWallet(delivery.driver, delivery.earning);
    }

    res.json({
      success: true,
      message: "Delivery status updated",
      delivery,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};


// Driver completed deliveries
export const myDeliveries = async (req, res) => {
  try {
    const deliveries = await Delivery.find({ driver: req.user._id });

    res.json({
      success: true,
      deliveries,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
