const express = require('express');
const Event = require('./eventModel');
const auth = require('./authMiddleware');

const router = express.Router();

// List events
router.get('/', async (req, res) => {
  try {
    const events = await Event.find().sort({ date: 1 });
    res.json(events);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get single event
router.get('/:id', async (req, res) => {
  try {
    const ev = await Event.findById(req.params.id);
    if (!ev) return res.status(404).json({ message: 'Event not found' });
    res.json(ev);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Create event (protected)
router.post('/', auth, async (req, res) => {
  try {
    const { title, description, date, price, seatsAvailable } = req.body;
    if (!title || !date) return res.status(400).json({ message: 'Missing required fields' });
    const ev = await Event.create({ title, description, date, price: price || 0, seatsAvailable: seatsAvailable || 0 });
    res.status(201).json(ev);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;
