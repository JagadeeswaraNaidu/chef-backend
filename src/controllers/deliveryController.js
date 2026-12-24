import Delivery from "../models/Delivery.js";
import Order from "../models/Order.js";
import { creditWallet } from "../utils/creditWallet.js";
import { createNotification } from "../utils/notify.js";
import { isValidObjectId } from "../validations/commonValidation.js";

const populateDelivery = (query) =>
  query.populate({
    path: "order",
    populate: [
      { path: "homemaker", select: "name phone address avatar" },
      { path: "customer", select: "name phone address avatar" },
      { path: "items.dish", select: "name price photos" },
    ],
  });

// Get available deliveries (Driver)
export const getAvailableDeliveries = async (req, res) => {
  try {
    const deliveries = await populateDelivery(
      Delivery.find({ status: "available" }).sort({ createdAt: -1 })
    );

    res.json({
      success: true,
      count: deliveries.length,
      deliveries,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get single delivery detail
export const getDeliveryById = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid delivery ID" });
    }

    const delivery = await populateDelivery(Delivery.findById(req.params.id));
    if (!delivery) {
      return res.status(404).json({ success: false, message: "Delivery not found" });
    }

    const isOwner = delivery.driver && String(delivery.driver) === String(req.user._id);
    if (delivery.status !== "available" && !isOwner) {
      return res.status(403).json({ success: false, message: "Not authorized to view this delivery" });
    }

    res.json({
      success: true,
      delivery,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Accept delivery
export const acceptDelivery = async (req, res) => {
  try {
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid delivery ID" });
    }

    const delivery = await populateDelivery(
      Delivery.findOneAndUpdate(
        { _id: req.params.id, status: "available" },
        { driver: req.user._id, status: "accepted" },
        { new: true }
      )
    );

    if (!delivery) {
      return res.status(400).json({
        success: false,
        message: "Delivery is no longer available",
      });
    }

    // Link driver to order
    if (delivery.order?._id) {
      await Order.findByIdAndUpdate(delivery.order._id, {
        $set: { driver: req.user._id },
      });

      await createNotification({
        user: delivery.order.customer?._id || delivery.order.customer,
        type: "delivery",
        title: "Driver Assigned",
        message: `${req.user.name} accepted your delivery and is heading to the kitchen`,
        link: `/customer/order/${delivery.order._id}`,
      });

      await createNotification({
        user: delivery.order.homemaker?._id || delivery.order.homemaker,
        type: "delivery",
        title: "Driver Assigned",
        message: `${req.user.name} will pick up Order #${String(delivery.order._id).slice(-6)}`,
        link: "/homemaker/orders",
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
    if (!isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: "Invalid delivery ID" });
    }

    const { status, proofNote = "", proofPhoto = "" } = req.body;
    const allowedStatuses = [
      "heading_pickup",
      "reached_pickup",
      "picked_up",
      "out_for_delivery",
      "delivered",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${allowedStatuses.join(", ")}`,
      });
    }

    const delivery = await Delivery.findOne({
      _id: req.params.id,
      driver: req.user._id,
    });

    if (!delivery) {
      return res.status(404).json({
        success: false,
        message: "Delivery not found",
      });
    }

    if (delivery.status === "delivered") {
      return res.status(400).json({
        success: false,
        message: "Delivery is already completed",
      });
    }

    delivery.status = status;
    if (proofNote) delivery.proofNote = proofNote;
    if (proofPhoto) delivery.proofPhoto = proofPhoto;

    const order = await Order.findById(delivery.order);

    // Sync Order status + credit wallets ONCE on delivery completion
    if (status === "out_for_delivery" && order) {
      order.status = "out_for_delivery";
      order.timeline.push({
        status: "out_for_delivery",
        time: new Date(),
        note: `Driver ${req.user.name} is on the way`,
      });
      await order.save();

      await createNotification({
        user: order.customer,
        type: "delivery",
        title: "Out for Delivery",
        message: "Your food is on the way!",
        link: `/customer/order/${order._id}`,
      });
    }

    if (status === "delivered") {
      delivery.deliveredAt = new Date();

      if (!delivery.walletCredited) {
        await creditWallet(delivery.driver, delivery.earning);
        delivery.walletCredited = true;
      }

      if (order) {
        order.status = "completed";
        order.timeline.push({
          status: "completed",
          time: new Date(),
          note: "Delivered successfully",
        });

        if (!order.walletCredited) {
          const hmCredit = order.subtotal || order.totalAmount;
          await creditWallet(order.homemaker, hmCredit);
          order.walletCredited = true;
        }
        await order.save();

        await createNotification({
          user: order.customer,
          type: "delivery",
          title: "Order Delivered",
          message: "Your order has been delivered. Enjoy your meal and leave a review!",
          link: `/customer/order/${order._id}`,
        });

        await createNotification({
          user: order.homemaker,
          type: "order",
          title: "Order Completed",
          message: `Order #${String(order._id).slice(-6)} delivered. Earnings credited!`,
          link: "/homemaker/earnings",
        });
      }
    }

    await delivery.save();

    const populated = await populateDelivery(Delivery.findById(delivery._id));

    res.json({
      success: true,
      message: "Delivery status updated",
      delivery: populated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Driver's assigned & completed deliveries
export const myDeliveries = async (req, res) => {
  try {
    const deliveries = await populateDelivery(
      Delivery.find({ driver: req.user._id }).sort({ updatedAt: -1 })
    );

    res.json({
      success: true,
      count: deliveries.length,
      deliveries,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Driver dashboard stats
export const getDriverStats = async (req, res) => {
  try {
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const startOfWeek = new Date();
    startOfWeek.setDate(startOfWeek.getDate() - 7);

    const myAll = await Delivery.find({ driver: req.user._id });
    const completed = myAll.filter((d) => d.status === "delivered");
    const active = myAll.filter((d) => d.status !== "delivered");

    const completedToday = completed.filter(
      (d) => new Date(d.deliveredAt || d.updatedAt) >= startOfDay
    );
    const completedWeek = completed.filter(
      (d) => new Date(d.deliveredAt || d.updatedAt) >= startOfWeek
    );

    const earningsToday = completedToday.reduce((sum, d) => sum + (d.earning || 0), 0);
    const earningsWeek = completedWeek.reduce((sum, d) => sum + (d.earning || 0), 0);
    const totalEarnings = completed.reduce((sum, d) => sum + (d.earning || 0), 0);

    res.json({
      success: true,
      stats: {
        deliveriesToday: completedToday.length,
        earningsToday: Number(earningsToday.toFixed(2)),
        weeklyDeliveries: completedWeek.length,
        weeklyEarnings: Number(earningsWeek.toFixed(2)),
        totalDeliveries: completed.length,
        activeCount: active.length,
        totalEarnings: Number(totalEarnings.toFixed(2)),
        avgPerDelivery:
          completed.length > 0 ? Number((totalEarnings / completed.length).toFixed(2)) : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
