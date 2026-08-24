const express = require('express');
const Booking = require('./bookingModel');
const Event = require('./eventModel');
const auth = require('./authMiddleware');

const router = express.Router();

// Create booking
router.post('/', auth, async (req, res) => {
  try {
    const { eventId, seats } = req.body;
    if (!eventId || !seats) return res.status(400).json({ message: 'Missing fields' });
    const ev = await Event.findById(eventId);
    if (!ev) return res.status(404).json({ message: 'Event not found' });
    if (ev.seatsAvailable < seats) return res.status(400).json({ message: 'Not enough seats available' });
    const totalPrice = seats * ev.price;
    const booking = await Booking.create({ user: req.user._id, event: ev._id, seats, totalPrice });
    ev.seatsAvailable -= seats;
    await ev.save();
    res.status(201).json(booking);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get user's bookings
router.get('/', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id }).populate('event');
    res.json(bookings);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
