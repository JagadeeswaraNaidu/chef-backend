import Wallet from "../models/Wallet.js";
import Order from "../models/Order.js";
import Delivery from "../models/Delivery.js";
import Payout from "../models/Payout.js";
import { requestPayout as walletRequestPayout } from "./walletController.js";

const getRangeStartDate = (range) => {
  const now = new Date();
  switch (range) {
    case "day":
      return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    case "week": {
      const d = new Date(now);
      d.setDate(d.getDate() - 7);
      return d;
    }
    case "year":
      return new Date(now.getFullYear(), 0, 1);
    case "month":
    default:
      return new Date(now.getFullYear(), now.getMonth(), 1);
  }
};

// GET /api/earnings/summary?range=day|week|month|year
export const getEarningsSummary = async (req, res) => {
  try {
    const range = req.query.range || "month";
    const startDate = getRangeStartDate(range);
    const monthStart = getRangeStartDate("month");
    const dayStart = getRangeStartDate("day");
    const weekStart = getRangeStartDate("week");

    let wallet = await Wallet.findOne({ user: req.user._id });
    if (!wallet) {
      wallet = await Wallet.create({ user: req.user._id });
    }

    let monthly = 0;
    let pending = 0;
    let today = 0;
    let week = 0;
    let totalCount = 0;

    if (req.user.role === "driver") {
      const deliveries = await Delivery.find({ driver: req.user._id });
      const completed = deliveries.filter((d) => d.status === "delivered");
      const active = deliveries.filter((d) => d.status !== "delivered");

      totalCount = completed.filter(
        (d) => new Date(d.deliveredAt || d.updatedAt) >= startDate
      ).length;

      monthly = completed
        .filter((d) => new Date(d.deliveredAt || d.updatedAt) >= monthStart)
        .reduce((sum, d) => sum + (d.earning || 0), 0);

      week = completed
        .filter((d) => new Date(d.deliveredAt || d.updatedAt) >= weekStart)
        .reduce((sum, d) => sum + (d.earning || 0), 0);

      today = completed
        .filter((d) => new Date(d.deliveredAt || d.updatedAt) >= dayStart)
        .reduce((sum, d) => sum + (d.earning || 0), 0);

      pending = active.reduce((sum, d) => sum + (d.earning || 0), 0);
    } else {
      const orders = await Order.find({
        homemaker: req.user._id,
        status: { $ne: "cancelled" },
      });

      const completed = orders.filter((o) => o.status === "completed");
      const active = orders.filter((o) => o.status !== "completed");

      totalCount = orders.filter((o) => new Date(o.createdAt) >= startDate).length;

      monthly = completed
        .filter((o) => new Date(o.updatedAt || o.createdAt) >= monthStart)
        .reduce((sum, o) => sum + (o.subtotal || o.totalAmount || 0), 0);

      week = completed
        .filter((o) => new Date(o.updatedAt || o.createdAt) >= weekStart)
        .reduce((sum, o) => sum + (o.subtotal || o.totalAmount || 0), 0);

      today = completed
        .filter((o) => new Date(o.updatedAt || o.createdAt) >= dayStart)
        .reduce((sum, o) => sum + (o.subtotal || o.totalAmount || 0), 0);

      pending = active.reduce((sum, o) => sum + (o.subtotal || o.totalAmount || 0), 0);
    }

    const pendingPayouts = await Payout.find({
      user: req.user._id,
      status: "requested",
    });
    const pendingPayoutAmount = pendingPayouts.reduce((sum, p) => sum + p.amount, 0);

    res.json({
      success: true,
      summary: {
        total: Number((wallet.totalEarned || 0).toFixed(2)),
        available: Number((wallet.balance || 0).toFixed(2)),
        monthly: Number(monthly.toFixed(2)),
        week: Number(week.toFixed(2)),
        today: Number(today.toFixed(2)),
        pending: Number(pending.toFixed(2)),
        pendingPayouts: Number(pendingPayoutAmount.toFixed(2)),
        count: totalCount,
        avgPerItem: totalCount > 0 ? Number((monthly / totalCount).toFixed(2)) : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// GET /api/earnings/transactions?range=day|week|month|year
export const getEarningsTransactions = async (req, res) => {
  try {
    const range = req.query.range || "month";
    const startDate = getRangeStartDate(range);

    let transactions = [];

    if (req.user.role === "driver") {
      const deliveries = await Delivery.find({
        driver: req.user._id,
        createdAt: { $gte: startDate },
      })
        .sort({ createdAt: -1 })
        .lean();

      transactions = deliveries.map((d) => ({
        _id: d._id,
        type: "delivery",
        date: new Date(d.deliveredAt || d.updatedAt || d.createdAt).toLocaleDateString(),
        createdAt: d.deliveredAt || d.updatedAt || d.createdAt,
        orderId: String(d.order).slice(-6).toUpperCase(),
        amount: Number(d.earning || 0),
        status: d.status === "delivered" ? "paid" : "pending",
      }));
    } else {
      const orders = await Order.find({
        homemaker: req.user._id,
        status: { $ne: "cancelled" },
        createdAt: { $gte: startDate },
      })
        .sort({ createdAt: -1 })
        .lean();

      transactions = orders.map((o) => ({
        _id: o._id,
        type: "order",
        date: new Date(o.createdAt).toLocaleDateString(),
        createdAt: o.createdAt,
        orderId: String(o._id).slice(-6).toUpperCase(),
        amount: Number(o.subtotal || o.totalAmount || 0),
        status: o.status === "completed" ? "paid" : "pending",
      }));
    }

    const payouts = await Payout.find({
      user: req.user._id,
      createdAt: { $gte: startDate },
    })
      .sort({ createdAt: -1 })
      .lean();

    const payoutTxs = payouts.map((p) => ({
      _id: p._id,
      type: "payout",
      date: new Date(p.createdAt).toLocaleDateString(),
      createdAt: p.createdAt,
      orderId: `PAY-${String(p._id).slice(-4).toUpperCase()}`,
      amount: -Number(p.amount || 0),
      status: p.status,
    }));

    const combined = [...transactions, ...payoutTxs].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );

    res.json({
      success: true,
      count: combined.length,
      transactions: combined,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export { walletRequestPayout as requestPayout };
