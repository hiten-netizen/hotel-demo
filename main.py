from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
import uuid

app = FastAPI(title="Hotel Grand Azure API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

rooms_db: dict = {
    "1": {
        "id": "1", "name": "Deluxe Ocean View", "type": "Deluxe", "price": 299,
        "capacity": 2, "size": "45 m²",
        "amenities": ["Ocean View", "King Bed", "Mini Bar", "Jacuzzi"],
        "gradient": "linear-gradient(135deg, #0f4c75, #1b6ca8)",
        "icon": "🌊"
    },
    "2": {
        "id": "2", "name": "Presidential Suite", "type": "Suite", "price": 799,
        "capacity": 4, "size": "120 m²",
        "amenities": ["Panoramic View", "2 Bedrooms", "Private Pool", "Butler Service"],
        "gradient": "linear-gradient(135deg, #2d1b69, #6a3d9a)",
        "icon": "👑"
    },
    "3": {
        "id": "3", "name": "Garden Villa", "type": "Villa", "price": 549,
        "capacity": 3, "size": "80 m²",
        "amenities": ["Garden View", "Private Terrace", "King Bed", "Full Kitchen"],
        "gradient": "linear-gradient(135deg, #1a4731, #2d8653)",
        "icon": "🌿"
    },
    "4": {
        "id": "4", "name": "Classic Double", "type": "Classic", "price": 149,
        "capacity": 2, "size": "28 m²",
        "amenities": ["City View", "Double Bed", "Work Desk", "Free WiFi"],
        "gradient": "linear-gradient(135deg, #4a3728, #8b6347)",
        "icon": "🏙️"
    },
    "5": {
        "id": "5", "name": "Family Suite", "type": "Suite", "price": 449,
        "capacity": 5, "size": "95 m²",
        "amenities": ["Garden View", "2 Bedrooms", "Living Room", "Kids Corner"],
        "gradient": "linear-gradient(135deg, #7b2d00, #c0541a)",
        "icon": "👨‍👩‍👧‍👦"
    },
    "6": {
        "id": "6", "name": "Penthouse Loft", "type": "Penthouse", "price": 1199,
        "capacity": 2, "size": "150 m²",
        "amenities": ["Skyline View", "Private Terrace", "Hot Tub", "Chef Service"],
        "gradient": "linear-gradient(135deg, #1a1a1a, #3d3d3d)",
        "icon": "✨"
    },
}

bookings_db: dict = {}


class BookingCreate(BaseModel):
    room_id: str
    guest_name: str
    guest_email: str
    phone: str
    check_in: date
    check_out: date
    guests: int
    special_requests: Optional[str] = ""


@app.get("/api/rooms")
def get_rooms():
    return list(rooms_db.values())


@app.get("/api/rooms/{room_id}")
def get_room(room_id: str):
    if room_id not in rooms_db:
        raise HTTPException(status_code=404, detail="Room not found")
    return rooms_db[room_id]


@app.post("/api/bookings", status_code=201)
def create_booking(booking: BookingCreate):
    if booking.room_id not in rooms_db:
        raise HTTPException(status_code=404, detail="Room not found")
    if booking.check_in >= booking.check_out:
        raise HTTPException(status_code=400, detail="Check-out must be after check-in")
    if booking.guests < 1:
        raise HTTPException(status_code=400, detail="At least 1 guest required")

    room = rooms_db[booking.room_id]
    nights = (booking.check_out - booking.check_in).days
    total_price = nights * room["price"]
    booking_id = str(uuid.uuid4())[:8].upper()

    new_booking = {
        "id": booking_id,
        "room_id": booking.room_id,
        "room_name": room["name"],
        "room_type": room["type"],
        "guest_name": booking.guest_name,
        "guest_email": booking.guest_email,
        "phone": booking.phone,
        "check_in": booking.check_in.isoformat(),
        "check_out": booking.check_out.isoformat(),
        "guests": booking.guests,
        "nights": nights,
        "total_price": total_price,
        "status": "Confirmed",
        "special_requests": booking.special_requests or "",
        "created_at": datetime.now().isoformat(),
    }
    bookings_db[booking_id] = new_booking
    return new_booking


@app.get("/api/bookings")
def get_bookings():
    return sorted(bookings_db.values(), key=lambda b: b["created_at"], reverse=True)


@app.get("/api/bookings/{booking_id}")
def get_booking(booking_id: str):
    if booking_id not in bookings_db:
        raise HTTPException(status_code=404, detail="Booking not found")
    return bookings_db[booking_id]


@app.patch("/api/bookings/{booking_id}/cancel")
def cancel_booking(booking_id: str):
    if booking_id not in bookings_db:
        raise HTTPException(status_code=404, detail="Booking not found")
    if bookings_db[booking_id]["status"] == "Cancelled":
        raise HTTPException(status_code=400, detail="Booking already cancelled")
    bookings_db[booking_id]["status"] = "Cancelled"
    return bookings_db[booking_id]


@app.get("/api/stats")
def get_stats():
    all_bookings = list(bookings_db.values())
    confirmed = [b for b in all_bookings if b["status"] == "Confirmed"]
    total_revenue = sum(b["total_price"] for b in confirmed)
    return {
        "total_bookings": len(all_bookings),
        "confirmed": len(confirmed),
        "cancelled": len(all_bookings) - len(confirmed),
        "total_rooms": len(rooms_db),
        "total_revenue": total_revenue,
    }


app.mount("/", StaticFiles(directory="static", html=True), name="static")
