const Notification = require("../models/Notification");

const createNotification = async ({ user, type, title, message, link }) => {
  try {
    if (!user) return null;
    return await Notification.create({
      user,
      type: type || "system",
      title,
      message,
      link: link || "",
    });
  } catch (err) {
    console.error("Failed to create notification:", err.message);
    return null;
  }
};

module.exports = { createNotification };
