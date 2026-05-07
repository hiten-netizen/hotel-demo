# Grand Azure Hotel — Demo App

A hotel management demo with a FastAPI backend and a vanilla HTML/CSS/JS frontend. Uses in-memory storage (no database).

## Stack

- **Backend:** Python 3.11+, FastAPI, Uvicorn
- **Frontend:** Vanilla HTML5 / CSS3 / JS (ES2020), no build step
- **Storage:** In-memory dicts (data resets on server restart)

## Project Structure

```
hotel-demo/
├── main.py           # FastAPI app — all routes and data
├── requirements.txt
├── CLAUDE.md
└── static/
    ├── index.html    # Single-page app shell
    ├── style.css     # All styles (dark navy/gold luxury theme)
    └── app.js        # All frontend logic (fetch, render, modal, toast)
```

## Running

```bash
pip install -r requirements.txt
uvicorn main:app --reload
# → http://127.0.0.1:8000
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/rooms` | List all 6 rooms |
| GET | `/api/rooms/{id}` | Get single room |
| POST | `/api/bookings` | Create booking |
| GET | `/api/bookings` | List all bookings (sorted newest first) |
| GET | `/api/bookings/{id}` | Get single booking |
| PATCH | `/api/bookings/{id}/cancel` | Cancel a booking |
| GET | `/api/stats` | Aggregate stats (counts + revenue) |

## Data Model

**Room** — `id`, `name`, `type`, `price` (per night), `capacity`, `size`, `amenities[]`, `gradient`, `icon`

**Booking** — `id` (8-char UUID prefix), `room_id`, `room_name`, `room_type`, `guest_name`, `guest_email`, `phone`, `check_in`, `check_out`, `guests`, `nights`, `total_price`, `status` (`Confirmed` | `Cancelled`), `special_requests`, `created_at`

## Frontend Architecture

- **Single page** with two tab views: *Rooms* and *Reservations*
- `loadRooms()` fetches `/api/rooms` on page load and renders cards
- Booking modal opens on "Book Now", pre-fills dates, computes price live
- `loadReservations()` fires when switching to the Reservations tab
- `loadStats()` updates both the hero stats bar and the dashboard cards
- Cancellation triggers `PATCH /api/bookings/{id}/cancel` and re-renders inline

## Design Tokens

- Primary background: `#0d1117` (deep navy)
- Surface: `#161b22`
- Accent/gold: `#c9a84c`
- Muted text: `#8b949e`
- Confirmed green: `#3fb950`
- Cancelled red: `#f85149`
