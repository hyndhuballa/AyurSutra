// server/models/index.js
const mongoose = require("mongoose");

// Import all models
const User = require("./User");
const Center = require("./Center");
const Appointment = require("./Appointment");
const TherapyNote = require("./TherapyNote");
const Notification = require("./Notification");
const Feedback = require("./Feedback");

// Export them in one object
module.exports = {
  User,
  Center,
  Appointment,
  TherapyNote,
  Notification,
  Feedback,
};
