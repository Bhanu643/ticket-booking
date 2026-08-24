Ticket Booking - Minimal MERN Implementation (No Email)

Overview
--------
This is a minimal MERN-style ticket booking project implementing core features:
- Role-based auth (customer / organiser / admin) using JWT
- Venues and events (organiser creates events tied to venue)
- Seat map per show with per-seat status: available / held / booked
- Seat hold TTL enforced via background job; held seats auto-release
- Concurrency protection using atomic MongoDB updates (findOneAndUpdate)
- Waitlist per category and auto-offer on cancellation (offer is time-limited)
- Simple frontend (unbundled React via CDN) to view events and seat maps, hold and book seats

This minimal version omits email delivery and QR generation as requested.

Quick setup (local)
-------------------
Requirements:
- Node 18+ (or compatible)
- MongoDB running locally (mongodb://localhost:27017)

1. Backend
   cd backend
   npm install
   copy .env.example to .env and edit if needed
   npm run dev   # uses nodemon if installed
   Server runs on http://localhost:5000

2. Frontend
   Open frontend/index.html in browser (it calls http://localhost:5000/api by default)

API endpoints (summary)
------------------------
Auth:
- POST /api/auth/register { name, email, password, role } -> { token }
- POST /api/auth/login { email, password } -> { token }

Venues (admin):
- POST /api/venues (admin) { name, rows, cols, seats[] }
- GET /api/venues

Events (organiser):
- POST /api/events (organiser) { title, venueId, datetime, prices }
- GET /api/events

Seats:
- GET /api/shows/:showId/seats -> list seats for show (seat._id used to hold/book)
- POST /api/shows/:showId/hold { seatIds } (requires auth) -> atomically hold seats for HOLD_TTL_SECONDS
- POST /api/shows/:showId/book { seatIds } (requires auth) -> book seats that are held by the user and not expired

Bookings:
- GET /api/bookings (auth) -> list user's bookings (organiser/admins can view all)
- POST /api/bookings/:bookingId/cancel (auth) -> cancel booking; frees seats and offers them to waitlist

Waitlist:
- POST /api/shows/:showId/waitlist { category } (auth) -> join waitlist for a category

DB schema (high level)
-----------------------
- User { name, email, passwordHash, role }
- Venue { name, rows, cols, seats: [{ seatLabel,row,col,category }] }
- Event { title, organiser, venue, datetime, prices }
- Seat { show, seatLabel, row, col, category, status, holder, holdUntil, bookingId }
- Booking { show, user, seats[], total, status, ref }
- WaitlistEntry { show, category, user, status, offerExpiresAt }

Seat hold & TTL (implementation)
---------------------------------
- When a customer requests a hold, the backend uses findOneAndUpdate per seat to transition only seats with status 'available' to 'held', setting holder and holdUntil = now + TTL. This update is atomic per seat and prevents two clients from both holding the same seat.
- If not all seats could be held, any successful holds of the current request are rolled back and the client receives HTTP 409 conflict, with details.
- A server-side housekeeping job runs every 15 seconds and releases seats whose holdUntil has passed: it sets status back to 'available' and clears holder/holdUntil.

Concurrency protection
----------------------
- Uses MongoDB atomic updates: findOneAndUpdate with a query on status:'available' ensures only one updater can claim the seat.
- Booking requires that the seats are still held by the booking user and holdUntil > now, checked server-side; then booking creates a Booking and updates seats to status:'booked' in bulk.
- This avoids the need for transactions or replica set requirements while remaining safe for single-document atomic updates.

Waitlist & auto-assignment flow
-------------------------------
- Users can join a waitlist for a show/category.
- When a booking is cancelled, the server iterates freed seats and attempts to find the earliest waitlist entry for that show/category with status 'waiting'. If found, that entry is set to 'offered' with offerExpiresAt = now + OFFER_TTL_SECONDS and the seat is held for that waitlist user by setting holder and holdUntil to the offer expiry.
- The waitlisted user must then complete booking using the normal booking endpoint (seats must be held by them). If not completed before offerExpiresAt, a background job resets the waitlist entry to 'waiting' and releases the seat; in a full implementation the server would then attempt the next entry immediately.

Files created
-------------
backend/: Express + Mongoose backend
frontend/: Minimal unbundled React UI (index.html)

Next steps / improvements (if you want them added)
--------------------------------------------------
- Add email notifications and QR code generation (skipped per request)
- Implement WebSocket or real-time updates instead of polling
- Use MongoDB transactions for multi-seat bookings when running on a replica set
- Add payment integration and seat pricing calculations

System design write-up: see SYSTEM_DESIGN.md
