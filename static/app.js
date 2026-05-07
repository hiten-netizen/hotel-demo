const API = '';
let allRooms = [];
let allBookings = [];
let selectedRoom = null;
let activeFilter = 'all';

// ── Init ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupDateDefaults();
  loadRooms();
  loadStats();
  setupSearchAndFilter();
});

// ── Navigation ────────────────────────────────────────
function setupNavigation() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
}

function switchTab(tab) {
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.querySelector(`.nav-btn[data-tab="${tab}"]`).classList.add('active');
  document.querySelectorAll('.tab-section').forEach(s => s.classList.add('hidden'));
  document.getElementById(`tab-${tab}`).classList.remove('hidden');
  if (tab === 'reservations') loadReservations();
}

function scrollToRooms() {
  document.querySelector('.main').scrollIntoView({ behavior: 'smooth' });
}

// ── Date Defaults ─────────────────────────────────────
function setupDateDefaults() {
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  const checkOut = new Date(today);
  checkOut.setDate(today.getDate() + 2);

  const fmt = d => d.toISOString().split('T')[0];
  const ciEl = document.getElementById('checkIn');
  const coEl = document.getElementById('checkOut');
  if (ciEl) { ciEl.min = fmt(today); ciEl.value = fmt(tomorrow); }
  if (coEl) { coEl.min = fmt(tomorrow); coEl.value = fmt(checkOut); }

  document.getElementById('checkIn')?.addEventListener('change', updatePriceSummary);
  document.getElementById('checkOut')?.addEventListener('change', updatePriceSummary);
}

// ── Rooms ─────────────────────────────────────────────
async function loadRooms() {
  try {
    const res = await fetch(`${API}/api/rooms`);
    allRooms = await res.json();
    renderRooms(allRooms);
    setupFilterButtons();
  } catch (e) {
    console.error('Failed to load rooms:', e);
    document.getElementById('roomsGrid').innerHTML =
      '<p style="color:var(--muted);text-align:center;grid-column:1/-1;padding:4rem">Unable to connect to server. Make sure the API is running.</p>';
  }
}

function renderRooms(rooms) {
  const grid = document.getElementById('roomsGrid');
  if (!rooms.length) {
    grid.innerHTML = '<p style="color:var(--muted);text-align:center;grid-column:1/-1;padding:4rem">No rooms match this filter.</p>';
    return;
  }
  grid.innerHTML = rooms.map((room, i) => `
    <div class="room-card" style="animation-delay:${i * 0.08}s">
      <div class="room-visual">
        <div class="room-visual-bg" style="background:${room.gradient}"></div>
        <div class="room-emoji">${room.icon}</div>
        <div class="room-type-badge">${room.type}</div>
      </div>
      <div class="room-body">
        <div class="room-name">${room.name}</div>
        <div class="room-meta">
          <span>📐 ${room.size}</span>
          <span>👤 Up to ${room.capacity} guests</span>
        </div>
        <div class="room-amenities">
          ${room.amenities.map(a => `<span class="amenity-tag">${a}</span>`).join('')}
        </div>
        <div class="room-footer">
          <div class="room-price">
            <span class="room-price-amount">$${room.price}</span>
            <span class="room-price-night"> / night</span>
          </div>
          <button class="btn-primary" onclick="openBookingModal('${room.id}')">Book Now</button>
        </div>
      </div>
    </div>
  `).join('');
}

function setupFilterButtons() {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      const filtered = activeFilter === 'all'
        ? allRooms
        : allRooms.filter(r => r.type === activeFilter);
      renderRooms(filtered);
    });
  });
}

// ── Stats ─────────────────────────────────────────────
async function loadStats() {
  try {
    const res = await fetch(`${API}/api/stats`);
    const s = await res.json();
    document.getElementById('statRooms').textContent = s.total_rooms;
    document.getElementById('statBookings').textContent = s.total_bookings;
    document.getElementById('statConfirmed').textContent = s.confirmed;
    document.getElementById('statRevenue').textContent = formatCurrency(s.total_revenue);
    document.getElementById('dTotal').textContent = s.total_bookings;
    document.getElementById('dConfirmed').textContent = s.confirmed;
    document.getElementById('dCancelled').textContent = s.cancelled;
    document.getElementById('dRevenue').textContent = formatCurrency(s.total_revenue);
  } catch (_) { /* stats are non-critical */ }
}

// ── Booking Modal ─────────────────────────────────────
function openBookingModal(roomId) {
  selectedRoom = allRooms.find(r => r.id === roomId);
  if (!selectedRoom) return;

  document.getElementById('modalRoomIcon').textContent = selectedRoom.icon;
  document.getElementById('modalRoomName').textContent = selectedRoom.name;
  document.getElementById('modalRoomPrice').textContent = `$${selectedRoom.price} per night`;
  document.getElementById('bookingForm').reset();
  setupDateDefaults();
  updatePriceSummary();

  document.getElementById('modalBackdrop').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeBookingModal() {
  document.getElementById('modalBackdrop').classList.remove('open');
  document.body.style.overflow = '';
  selectedRoom = null;
}

function closeModal(e) {
  if (e.target === document.getElementById('modalBackdrop')) closeBookingModal();
}

document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeBookingModal();
});

function updatePriceSummary() {
  if (!selectedRoom) return;
  const ci = document.getElementById('checkIn')?.value;
  const co = document.getElementById('checkOut')?.value;
  const summary = document.getElementById('priceSummary');
  if (!ci || !co) { summary.style.display = 'none'; return; }

  const nights = Math.round((new Date(co) - new Date(ci)) / 86400000);
  if (nights <= 0) { summary.style.display = 'none'; return; }

  const total = nights * selectedRoom.price;
  document.getElementById('priceBreakdown').textContent =
    `${nights} night${nights > 1 ? 's' : ''} × $${selectedRoom.price}`;
  document.getElementById('priceTotal').textContent = formatCurrency(total);
  summary.style.display = 'block';
}

// ── Submit Booking ────────────────────────────────────
async function submitBooking(e) {
  e.preventDefault();
  if (!selectedRoom) return;

  const btn = document.getElementById('btnSubmit');
  btn.disabled = true;
  btn.textContent = 'Processing…';

  const payload = {
    room_id: selectedRoom.id,
    guest_name: document.getElementById('guestName').value.trim(),
    guest_email: document.getElementById('guestEmail').value.trim(),
    phone: document.getElementById('guestPhone').value.trim(),
    check_in: document.getElementById('checkIn').value,
    check_out: document.getElementById('checkOut').value,
    guests: parseInt(document.getElementById('numGuests').value),
    special_requests: document.getElementById('specialRequests').value.trim(),
  };

  try {
    const res = await fetch(`${API}/api/bookings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.detail || 'Booking failed');
    }

    const booking = await res.json();
    closeBookingModal();
    showToast(
      'Reservation Confirmed!',
      `Booking #${booking.id} · ${booking.room_name} · ${formatCurrency(booking.total_price)}`
    );
    loadStats();
  } catch (err) {
    showToast('Booking Failed', err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Confirm Reservation';
  }
}

// ── Reservations ──────────────────────────────────────
async function loadReservations() {
  try {
    const res = await fetch(`${API}/api/bookings`);
    allBookings = await res.json();
    renderReservations();
    loadStats();
  } catch (e) {
    console.error('Failed to load reservations:', e);
  }
}

function renderReservations(bookings = null) {
  const list = bookings ?? filterBookings();
  const tbody = document.getElementById('reservationsBody');
  const empty = document.getElementById('emptyState');
  const wrapper = document.querySelector('.table-wrapper');

  if (!list.length) {
    tbody.innerHTML = '';
    empty.classList.remove('hidden');
    wrapper.querySelector('.reservations-table').style.display = 'none';
    return;
  }

  empty.classList.add('hidden');
  wrapper.querySelector('.reservations-table').style.display = '';

  tbody.innerHTML = list.map(b => `
    <tr>
      <td><span class="booking-id">#${b.id}</span></td>
      <td>
        <div class="guest-name">${escHtml(b.guest_name)}</div>
        <div class="guest-email">${escHtml(b.guest_email)}</div>
      </td>
      <td>${escHtml(b.room_name)}<br/><span style="font-size:0.78rem;color:var(--muted)">${escHtml(b.room_type)}</span></td>
      <td>${formatDate(b.check_in)}</td>
      <td>${formatDate(b.check_out)}</td>
      <td>${b.nights}</td>
      <td>${b.guests}</td>
      <td style="color:var(--gold);font-weight:700">${formatCurrency(b.total_price)}</td>
      <td>
        <span class="badge ${b.status === 'Confirmed' ? 'badge-confirmed' : 'badge-cancelled'}">
          ${b.status === 'Confirmed' ? '● ' : '○ '}${b.status}
        </span>
      </td>
      <td>
        <button
          class="btn-cancel"
          onclick="cancelBooking('${b.id}')"
          ${b.status === 'Cancelled' ? 'disabled' : ''}
        >Cancel</button>
      </td>
    </tr>
  `).join('');
}

function filterBookings() {
  const q = document.getElementById('searchInput')?.value.toLowerCase() || '';
  const status = document.getElementById('statusFilter')?.value || 'all';
  return allBookings.filter(b => {
    const matchQuery = !q ||
      b.guest_name.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q) ||
      b.room_name.toLowerCase().includes(q);
    const matchStatus = status === 'all' || b.status === status;
    return matchQuery && matchStatus;
  });
}

function setupSearchAndFilter() {
  document.getElementById('searchInput')?.addEventListener('input', () => renderReservations());
  document.getElementById('statusFilter')?.addEventListener('change', () => renderReservations());
}

async function cancelBooking(bookingId) {
  if (!confirm(`Cancel booking #${bookingId}? This cannot be undone.`)) return;
  try {
    const res = await fetch(`${API}/api/bookings/${bookingId}/cancel`, { method: 'PATCH' });
    if (!res.ok) throw new Error('Failed to cancel');
    await loadReservations();
    showToast('Booking Cancelled', `Reservation #${bookingId} has been cancelled.`);
  } catch (e) {
    showToast('Error', 'Could not cancel the booking.', true);
  }
}

// ── Toast ─────────────────────────────────────────────
let toastTimer;
function showToast(title, msg, isError = false) {
  const toast = document.getElementById('toast');
  const icon = toast.querySelector('.toast-icon');
  document.getElementById('toastTitle').textContent = title;
  document.getElementById('toastMsg').textContent = msg;

  if (isError) {
    toast.style.borderColor = 'rgba(218,54,51,0.4)';
    icon.style.background = 'rgba(218,54,51,0.2)';
    icon.style.color = '#f85149';
    icon.textContent = '✕';
  } else {
    toast.style.borderColor = 'rgba(46,160,67,0.4)';
    icon.style.background = 'rgba(46,160,67,0.2)';
    icon.style.color = '#3fb950';
    icon.textContent = '✓';
  }

  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 4000);
}

// ── Utils ─────────────────────────────────────────────
function formatCurrency(n) {
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function formatDate(d) {
  return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function escHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}
