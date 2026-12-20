const Notification = require('../models/Notification');

const sendNotification = async (userId, { title, message, type = 'system', data = {} }) => {
  try {
    await Notification.create({ user: userId, title, message, type, data });
  } catch (error) {
    console.error('Notification error:', error.message);
  }
};

module.exports = sendNotification;
