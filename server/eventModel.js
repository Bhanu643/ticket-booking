const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String },
  date: { type: Date, required: true },
  price: { type: Number, required: true, default: 0 },
  seatsAvailable: { type: Number, required: true, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Event', eventSchema);
