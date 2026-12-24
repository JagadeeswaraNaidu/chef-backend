import Notification from "../models/Notification.js";

export const createNotification = async ({ user, type = "system", title, message, link = "" }) => {
  try {
    if (!user || !title || !message) return null;
    return await Notification.create({ user, type, title, message, link });
  } catch (err) {
    // Non-blocking notification failure should not break primary flow
    console.error("Notification creation failed:", err.message);
    return null;
  }
};
