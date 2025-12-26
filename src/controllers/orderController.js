import Order from "../models/Order.js";
import Dish from "../models/Dish.js";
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


// Customer places order
export const placeOrder = async (req, res) => {
  try {
    const { items } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No items in order",
      });
    }

    let total = 0;
    let homemakerId = null;

    for (let item of items) {
      const dish = await Dish.findById(item.dish);
      if (!dish || !dish.isAvailable) {
        return res.status(400).json({
          success: false,
          message: "Dish not available",
        });
      }

      total += dish.price * item.quantity;
      homemakerId = dish.homemaker;
    }

    const order = await Order.create({
      customer: req.user._id,
      homemaker: homemakerId,
      items: items.map((item) => ({
        dish: item.dish,
        quantity: item.quantity,
        price: item.price,
      })),
      totalAmount: total,
    });

    res.status(201).json({
      success: true,
      message: "Order placed successfully",
      order,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Customer order history
export const getCustomerOrders = async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .populate("items.dish", "name price")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      orders,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// HomeMaker view orders
export const getHomeMakerOrders = async (req, res) => {
  try {
    const orders = await Order.find({ homemaker: req.user._id })
      .populate("items.dish", "name")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      orders,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// HomeMaker update order status
export const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const order = await Order.findOneAndUpdate(
      { _id: req.params.id, homemaker: req.user._id },
      { status },
      { new: true }
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    // Credit homemaker when order completed
    if (status === "completed") {
      await creditWallet(order.homemaker, order.totalAmount);
    }

    res.json({
      success: true,
      message: "Order status updated",
      order,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
