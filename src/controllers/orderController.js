import Order from "../models/Order.js";
import Dish from "../models/Dish.js";
import Delivery from "../models/Delivery.js";
import HomeMakerProfile from "../models/HomeMakerProfile.js";
import User from "../models/User.js";
import { creditWallet } from "../utils/creditWallet.js";
import { createNotification } from "../utils/notify.js";
import { isValidObjectId } from "../validations/commonValidation.js";

const DELIVERY_FEE = 30;
const PLATFORM_FEE = 10;

// Customer places order (splits cleanly per homemaker if cart has multiple kitchens)
export const placeOrder = async (req, res) => {
  try {
    const {
      items,
      deliveryType = "delivery",
      deliveryAddress = "",
      deliverySlot = "ASAP (30-45 mins)",
      notes = "",
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No items in order",
      });
    }

    if (deliveryType === "delivery" && !deliveryAddress.trim()) {
      return res.status(400).json({
        success: false,
        message: "Delivery address is required",
      });
    }

    // Validate all dishes and group by homemaker
    const groups = new Map();
    const validatedDishes = [];

    for (const item of items) {
      const dishId = item.dish || item.dishId;
      const quantity = Number(item.quantity);

      if (!dishId || !isValidObjectId(dishId)) {
        return res.status(400).json({ success: false, message: "Invalid dish in order" });
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        return res.status(400).json({ success: false, message: "Quantity must be at least 1" });
      }

      const dish = await Dish.findById(dishId);
      if (!dish || !dish.isAvailable) {
        return res.status(400).json({
          success: false,
          message: `Dish "${dish?.name || "Unknown"}" is not available`,
        });
      }

      if (dish.stock < quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${dish.name}". Available: ${dish.stock}`,
        });
      }

      const hmProfile = await HomeMakerProfile.findOne({ user: dish.homemaker });
      if (hmProfile?.isPaused) {
        return res.status(400).json({
          success: false,
          message: `Kitchen "${hmProfile.kitchenName}" is currently paused and not accepting orders`,
        });
      }

      const hmKey = String(dish.homemaker);
      if (!groups.has(hmKey)) {
        groups.set(hmKey, { homemaker: dish.homemaker, items: [], subtotal: 0 });
      }

      const group = groups.get(hmKey);
      group.items.push({
        dish: dish._id,
        name: dish.name,
        quantity,
        price: dish.price, // authoritative DB price
      });
      group.subtotal += dish.price * quantity;
      validatedDishes.push({ dishId: dish._id, quantity });
    }

    // Decrement stock for each validated item
    for (const entry of validatedDishes) {
      const updated = await Dish.findOneAndUpdate(
        { _id: entry.dishId, stock: { $gte: entry.quantity } },
        { $inc: { stock: -entry.quantity } },
        { new: true }
      );
      if (!updated) {
        return res.status(409).json({
          success: false,
          message: "One or more dishes ran out of stock. Please refresh your cart.",
        });
      }
      if (updated.stock === 0) {
        updated.isAvailable = false;
        await updated.save();
      }
    }

    const createdOrders = [];
    const deliveryFee = deliveryType === "delivery" ? DELIVERY_FEE : 0;

    for (const group of groups.values()) {
      const subtotal = Number(group.subtotal.toFixed(2));
      const totalAmount = Number((subtotal + deliveryFee + PLATFORM_FEE).toFixed(2));

      const order = await Order.create({
        customer: req.user._id,
        homemaker: group.homemaker,
        items: group.items,
        subtotal,
        deliveryFee,
        platformFee: PLATFORM_FEE,
        totalAmount,
        deliveryType,
        deliveryAddress: deliveryAddress.trim(),
        deliverySlot,
        notes: notes.trim(),
        status: "placed",
        timeline: [{ status: "placed", time: new Date(), note: "Order placed by customer" }],
      });

      createdOrders.push(order);

      await HomeMakerProfile.findOneAndUpdate(
        { user: group.homemaker },
        { $inc: { totalOrders: 1 } }
      );

      await createNotification({
        user: group.homemaker,
        type: "order",
        title: "New Order Received",
        message: `${req.user.name} placed an order worth ₹${totalAmount.toFixed(2)}`,
        link: "/homemaker/orders",
      });
    }

    res.status(201).json({
      success: true,
      message: createdOrders.length > 1 ? "Orders placed successfully" : "Order placed successfully",
      order: createdOrders[0],
      orders: createdOrders,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Customer order history
export const getCustomerOrders = async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user._id })
      .populate("items.dish", "name price photos")
      .populate("homemaker", "name phone address avatar")
      .populate("driver", "name phone")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: orders.length,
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
      .populate("items.dish", "name price photos")
      .populate("customer", "name phone address avatar")
      .populate("driver", "name phone")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: orders.length,
      orders,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get single order details (customer, homemaker, or assigned driver)
export const getOrderById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID" });
    }

    const order = await Order.findById(req.params.id)
      .populate("items.dish", "name price photos")
      .populate("customer", "name phone address avatar")
      .populate("homemaker", "name phone address avatar")
      .populate("driver", "name phone avatar vehicleType vehicleModel licensePlate");

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const userId = String(req.user._id);
    const isParticipant =
      String(order.customer?._id || order.customer) === userId ||
      String(order.homemaker?._id || order.homemaker) === userId ||
      (order.driver && String(order.driver?._id || order.driver) === userId);

    if (!isParticipant) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view this order",
      });
    }

    const delivery = await Delivery.findOne({ order: order._id }).populate(
      "driver",
      "name phone vehicleType vehicleModel licensePlate"
    );

    res.json({
      success: true,
      order,
      delivery,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Customer cancels own placed order
export const cancelOrder = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID" });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      customer: req.user._id,
    });

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (order.status !== "placed") {
      return res.status(400).json({
        success: false,
        message: "Only newly placed orders can be cancelled",
      });
    }

    order.status = "cancelled";
    order.timeline.push({
      status: "cancelled",
      time: new Date(),
      note: "Cancelled by customer",
    });
    await order.save();

    // Restore dish stock
    for (const item of order.items) {
      await Dish.findByIdAndUpdate(item.dish, {
        $inc: { stock: item.quantity },
        $set: { isAvailable: true },
      });
    }

    await createNotification({
      user: order.homemaker,
      type: "order",
      title: "Order Cancelled",
      message: `Order #${String(order._id).slice(-6)} was cancelled by customer`,
      link: "/homemaker/orders",
    });

    res.json({
      success: true,
      message: "Order cancelled",
      order,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// HomeMaker update order status
export const updateOrderStatus = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid order ID" });
    }

    const { status } = req.body;
    const allowedStatuses = ["accepted", "cooking", "ready", "completed", "cancelled"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${allowedStatuses.join(", ")}`,
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      homemaker: req.user._id,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found",
      });
    }

    if (order.status === "cancelled" || order.status === "completed") {
      return res.status(400).json({
        success: false,
        message: `Order is already ${order.status}`,
      });
    }

    const previousStatus = order.status;
    order.status = status;
    order.timeline.push({
      status,
      time: new Date(),
      note: `Updated by kitchen from ${previousStatus} to ${status}`,
    });

    // Restore stock if kitchen cancels
    if (status === "cancelled" && previousStatus !== "cancelled") {
      for (const item of order.items) {
        await Dish.findByIdAndUpdate(item.dish, {
          $inc: { stock: item.quantity },
          $set: { isAvailable: true },
        });
      }
    }

    // Credit homemaker wallet ONCE when completed
    if (status === "completed" && !order.walletCredited) {
      const creditAmount = order.subtotal || order.totalAmount;
      await creditWallet(order.homemaker, creditAmount);
      order.walletCredited = true;
    }

    await order.save();

    // Auto-create available Delivery record when order is ready for delivery
    if (status === "ready" && order.deliveryType === "delivery") {
      const existingDelivery = await Delivery.findOne({ order: order._id });
      if (!existingDelivery) {
        const [hmUser, hmProfile, customerUser] = await Promise.all([
          User.findById(order.homemaker).select("name phone address"),
          HomeMakerProfile.findOne({ user: order.homemaker }).select("kitchenName address"),
          User.findById(order.customer).select("name phone address"),
        ]);

        await Delivery.create({
          order: order._id,
          status: "available",
          earning: order.deliveryFee || 50,
          pickup: {
            name: hmProfile?.kitchenName || hmUser?.name || "Home Kitchen",
            address: hmProfile?.address || hmUser?.address || "Kitchen Address",
            phone: hmUser?.phone || "",
          },
          dropoff: {
            name: customerUser?.name || "Customer",
            address: order.deliveryAddress || customerUser?.address || "Customer Address",
            phone: customerUser?.phone || "",
          },
        });
      }
    }

    const statusMessages = {
      accepted: "Your order has been accepted by the kitchen!",
      cooking: "Your delicious meal is now being prepared.",
      ready:
        order.deliveryType === "delivery"
          ? "Your order is ready and awaiting a delivery driver!"
          : "Your order is ready for pickup!",
      completed: "Your order has been completed. Enjoy your meal!",
      cancelled: "Your order was cancelled by the kitchen.",
    };

    await createNotification({
      user: order.customer,
      type: "order",
      title: `Order ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: statusMessages[status] || `Order status updated to ${status}`,
      link: `/customer/order/${order._id}`,
    });

    const populated = await Order.findById(order._id)
      .populate("items.dish", "name price photos")
      .populate("customer", "name phone address avatar")
      .populate("driver", "name phone");

    res.json({
      success: true,
      message: "Order status updated",
      order: populated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
