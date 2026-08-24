const express = require("express");
const cors = require("cors");
const mongoose = require('mongoose');
const cookieParser = require('cookie-parser');
require("dotenv").config();

const authRoutes = require('./authRoutes');
const eventsRoutes = require('./eventsRoutes');
const bookingsRoutes = require('./bookingsRoutes');

const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/bookings', bookingsRoutes);

app.get('/', (req, res) => {
  res.send('Ticket Booking Backend is Running');
});

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/ticket-booking';

mongoose.connect(MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(async () => {
    console.log('Connected to MongoDB');

    // seed some events if none exist
    try {
      const Event = require('./eventModel');
      const count = await Event.countDocuments();
      if (count === 0) {
        console.log('Seeding sample events...');
        await Event.create([
          { title: 'Rock Concert', description: 'An amazing rock concert', date: new Date(Date.now() + 7*24*60*60*1000), price: 50, seatsAvailable: 100 },
          { title: 'Comedy Night', description: 'Stand-up comedy show', date: new Date(Date.now() + 14*24*60*60*1000), price: 20, seatsAvailable: 80 },
          { title: 'Theatre Play', description: 'A dramatic performance', date: new Date(Date.now() + 21*24*60*60*1000), price: 35, seatsAvailable: 50 }
        ]);
        console.log('Sample events created');
      }
    } catch (err) {
      console.warn('Seeding events failed:', err.message);
    }

    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect to MongoDB', err);
    process.exit(1);
  });