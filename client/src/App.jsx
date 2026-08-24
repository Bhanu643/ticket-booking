import { useEffect, useState } from 'react'
import './App.css'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';

function App() {
  const [view, setView] = useState('events'); // events | login | register | bookings
  const [token, setToken] = useState(localStorage.getItem('token') || '');
  const [user, setUser] = useState(null);
  const [events, setEvents] = useState([]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    fetchEvents();
    if (token) fetchMe();
  }, [token]);

  async function fetchEvents() {
    try {
      const res = await fetch(`${API_BASE}/api/events`);
      const data = await res.json();
      setEvents(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function fetchMe() {
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } });
      if (!res.ok) return setUser(null);
      const data = await res.json();
      setUser(data.user);
    } catch (err) {
      console.error(err);
      setUser(null);
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = await res.json();
      if (data.token) {
        setToken(data.token);
        localStorage.setItem('token', data.token);
        setView('events');
      } else {
        alert(data.message || 'Registration failed');
      }
    } catch (err) { console.error(err); }
  }

  async function handleLogin(e) {
    e.preventDefault();
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await res.json();
      if (data.token) {
        setToken(data.token);
        localStorage.setItem('token', data.token);
        setView('events');
      } else {
        alert(data.message || 'Login failed');
      }
    } catch (err) { console.error(err); }
  }

  function logout() {
    setToken('');
    localStorage.removeItem('token');
    setUser(null);
  }

  async function bookEvent(eventId) {
    const seats = parseInt(prompt('Number of seats to book', '1')) || 1;
    try {
      const res = await fetch(`${API_BASE}/api/bookings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ eventId, seats })
      });
      const data = await res.json();
      if (res.ok) {
        alert('Booking successful');
        fetchEvents();
      } else {
        alert(data.message || 'Booking failed');
      }
    } catch (err) { console.error(err); }
  }

  async function viewBookings() {
    try {
      const res = await fetch(`${API_BASE}/api/bookings`, { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setBookings(data);
      setView('bookings');
    } catch (err) { console.error(err); }
  }

  return (
    <div className="app-root">
      <header>
        <h1>Ticket Booking</h1>
        <nav>
          <button onClick={() => setView('events')}>Events</button>
          {!token ? (
            <>
              <button onClick={() => setView('login')}>Login</button>
              <button onClick={() => setView('register')}>Register</button>
            </>
          ) : (
            <>
              <button onClick={viewBookings}>My Bookings</button>
              <button onClick={logout}>Logout</button>
            </>
          )}
        </nav>
      </header>

      <main>
        {view === 'events' && (
          <section>
            <h2>Upcoming Events</h2>
            {events.length === 0 && <p>No events yet</p>}
            <ul>
              {events.map(ev => (
                <li key={ev._id}>
                  <h3>{ev.title}</h3>
                  <p>{new Date(ev.date).toLocaleString()}</p>
                  <p>{ev.description}</p>
                  <p>Price: {ev.price} | Seats left: {ev.seatsAvailable}</p>
                  <button disabled={!token || ev.seatsAvailable <= 0} onClick={() => bookEvent(ev._id)}>
                    {token ? 'Book' : 'Login to book'}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {view === 'register' && (
          <section>
            <h2>Register</h2>
            <form onSubmit={handleRegister}>
              <input placeholder="Name" value={name} onChange={e => setName(e.target.value)} required />
              <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
              <input placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
              <button type="submit">Register</button>
            </form>
          </section>
        )}

        {view === 'login' && (
          <section>
            <h2>Login</h2>
            <form onSubmit={handleLogin}>
              <input placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} required />
              <input placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} required />
              <button type="submit">Login</button>
            </form>
          </section>
        )}

        {view === 'bookings' && (
          <section>
            <h2>My Bookings</h2>
            {bookings.length === 0 && <p>No bookings</p>}
            <ul>
              {bookings.map(b => (
                <li key={b._id}>
                  <h3>{b.event?.title}</h3>
                  <p>Seats: {b.seats} | Total: {b.totalPrice}</p>
                  <p>Booked at: {new Date(b.createdAt).toLocaleString()}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <footer>
        <small>Simple ticket booking demo</small>
      </footer>
    </div>
  )
}

export default App

