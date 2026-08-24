System design (seat hold, TTL, concurrency, waitlist) - short write-up

Seat hold and TTL mechanism
---------------------------
Seats are modeled as individual documents (Seat) with fields: show, seatLabel, category, status, holder, holdUntil. When a customer selects seats, the server attempts to claim each seat by performing an atomic conditional update (findOneAndUpdate) that only transitions seats with status:'available' to status:'held', sets holder to the user id, and sets holdUntil to now + TTL. This per-seat atomic update prevents two concurrent clients from both claiming the same seat because only the first conditional update matching status:'available' will succeed.

Held seats are temporary. The system runs a periodic housekeeping job (every 15 seconds) that finds seats whose holdUntil <= now and that are still in status:'held' and releases them by setting status back to 'available' and clearing holder and holdUntil. This ensures abandoned checkouts free seats without user action and keeps the seat map accurate.

Concurrency prevention on booking
---------------------------------
To protect against race conditions during booking, the booking flow requires the seats to already be held by the requesting user with holdUntil > now. The booking endpoint verifies that requirement server-side. Booking then creates a Booking record and updates the involved seats to status:'booked' and writes bookingId. The verification + atomic update steps avoid double-booking: even if two processes attempt to book the same seat, only the one where the seat is held by the user will succeed because the other will fail the held-by-user check.

This design intentionally uses single-document atomic updates instead of multi-document transactions to keep the implementation simple and runnable on a default local MongoDB instance (no replica set required). For production or multi-seat strong consistency across documents, MongoDB transactions are recommended (requires a replica set).

Waitlist auto-assignment flow and time-limited offers
---------------------------------------------------
Each event-category pair can have a FIFO waitlist implemented by WaitlistEntry documents. When seats become free (for example after a cancellation), the server checks the queue for matching entries and picks the earliest entry with status 'waiting'. That entry is transitioned to 'offered' and assigned a time-limited offerExpiresAt (now + OFFER_TTL). Concurrently, the freed seat is held specifically for the waitlist user by setting holder and holdUntil equal to the offer expiry. This effectively creates a time-limited hold for the waitlist user.

The waitlisted user must then perform the normal booking flow within the offer TTL to convert the hold to a confirmed booking. If the user fails to do so before offerExpiresAt, a housekeeping job reverts the waitlist entry back to 'waiting' and releases the seat, at which point the server may attempt to offer the seat to the next person in line.

Design trade-offs and rationale
------------------------------
- Per-seat atomic updates provide strong-enough concurrency protection for a minimal system and can be executed on a default MongoDB server without replica set/transaction setup. This keeps local dev and simple deployments straightforward.
- A background cleanup loop enforces TTL expiry. Using a MongoDB TTL index directly is possible if seat hold documents were stored as separate expiration documents, but the periodic job is simpler to reason about and allows coordinated handling of waitlist offers.
- The system accepts that holding multiple seats in one operation uses per-seat atomic updates rather than a multi-document transaction. To ensure fairness, if a multi-seat hold partially fails, the system rolls back any seats successfully held for that request. This avoids partial holds.
- Waitlist offers are implemented as stateful entries and offers are time-limited. In production, notifications (email/SMS/push) would be sent immediately. Here the system sets the offered state and the frontend/polling or real-time layer would indicate an available offer.

Scalability and next steps
--------------------------
- For higher scale, move the background job to a separate worker/process or use Redis for TTL/locking semantics.
- Replace polling with WebSockets (Socket.io) or server-sent events for real-time seat map updates.
- Use MongoDB transactions (replica set) for atomic multi-seat booking and stricter guarantees.
- Implement notification and retry flows for waitlist offers and backoff for high contention events.

This minimal design focuses on the evaluation axes requested: a clear TTL-based auto-release, per-seat atomic updates for concurrency protection, waitlist auto-assignment with time-limited offers, and a seat map data model that supports per-seat status updates and frontend rendering.
