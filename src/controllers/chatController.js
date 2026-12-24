import ChatMessage from "../models/ChatMessage.js";
import Order from "../models/Order.js";
import { createNotification } from "../utils/notify.js";
import { isValidObjectId } from "../validations/commonValidation.js";

const canAccessOrderChat = (order, userId) => {
  const uid = String(userId);
  return (
    String(order.customer) === uid ||
    String(order.homemaker) === uid ||
    (order.driver && String(order.driver) === uid)
  );
};

// GET /api/chat/:orderId
export const getOrderMessages = async (req, res) => {
  try {
    const { orderId } = req.params;
    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: "Invalid order ID" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (!canAccessOrderChat(order, req.user._id)) {
      return res.status(403).json({ success: false, message: "Not authorized for this chat" });
    }

    const messages = await ChatMessage.find({ order: orderId }).sort({ createdAt: 1 });

    // Mark messages from other users as read
    await ChatMessage.updateMany(
      { order: orderId, sender: { $ne: req.user._id }, isRead: false },
      { $set: { isRead: true } }
    );

    res.json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// POST /api/chat/:orderId
export const sendOrderMessage = async (req, res) => {
  try {
    const { orderId } = req.params;
    const text = req.body?.text?.trim();

    if (!isValidObjectId(orderId)) {
      return res.status(400).json({ success: false, message: "Invalid order ID" });
    }
    if (!text) {
      return res.status(400).json({ success: false, message: "Message text is required" });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    if (!canAccessOrderChat(order, req.user._id)) {
      return res.status(403).json({ success: false, message: "Not authorized for this chat" });
    }

    const message = await ChatMessage.create({
      order: orderId,
      sender: req.user._id,
      senderName: req.user.name,
      senderRole: req.user.role,
      text,
    });

    // Notify other participants
    const recipients = [order.customer, order.homemaker, order.driver].filter(
      (id) => id && String(id) !== String(req.user._id)
    );
    const uniqueRecipients = [...new Set(recipients.map(String))];

    for (const recipientId of uniqueRecipients) {
      await createNotification({
        user: recipientId,
        type: "chat",
        title: `New message from ${req.user.name}`,
        message: text.slice(0, 80),
        link:
          recipientId === String(order.customer)
            ? `/customer/order/${order._id}`
            : recipientId === String(order.homemaker)
              ? "/homemaker/orders"
              : "/driver/deliveries",
      });
    }

    res.status(201).json({
      success: true,
      message: "Message sent",
      chatMessage: message,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
