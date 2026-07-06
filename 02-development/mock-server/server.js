import express from 'express';
import cors from 'cors';
import { v4 as uuidv4 } from 'uuid';

const app = express();
app.use(cors());
app.use(express.json());

// ── In-memory storage ──

const users = new Map(); // phone -> user
const bookings = new Map(); // bookingId -> booking
const slots = new Map(); // slotId -> slot
const instructors = new Map(); // instructorId -> instructor
const routes = new Map(); // routeId -> route
const pushTokens = new Map(); // token -> { phone, platform }

// ── Seed data ──

const route1Id = uuidv4();
const route2Id = uuidv4();
routes.set(route1Id, {
  id: route1Id,
  name: 'Новичковая трасса',
  description: 'Для начинающих',
  type: 'novice',
  capacity_cap: 8,
  duration_min: 15,
});
routes.set(route2Id, {
  id: route2Id,
  name: 'Опытная трасса',
  description: 'Для опытных',
  type: 'experienced',
  capacity_cap: 14,
  duration_min: 20,
});

const instructor1Id = uuidv4();
const instructor2Id = uuidv4();
instructors.set(instructor1Id, { id: instructor1Id, name: 'Игорь К.' });
instructors.set(instructor2Id, { id: instructor2Id, name: 'Алексей М.' });

// Generate slots for next 7 days
const now = new Date();
for (let day = 0; day < 7; day++) {
  const date = new Date(now);
  date.setDate(date.getDate() + day);
  date.setHours(10, 0, 0, 0);

  // 3 slots per day
  for (let slot = 0; slot < 3; slot++) {
    const startAt = new Date(date);
    startAt.setHours(startAt.getHours() + slot * 4);

    const routeId = slot % 2 === 0 ? route1Id : route2Id;
    const route = routes.get(routeId);
    const instructorId = slot % 2 === 0 ? instructor1Id : instructor2Id;
    const instructor = instructors.get(instructorId);

    const slotId = uuidv4();
    const totalSeats = route.capacity_cap;
    const freeSeats = Math.floor(Math.random() * totalSeats);

    slots.set(slotId, {
      id: slotId,
      start_at: startAt.toISOString(),
      route,
      instructor,
      total_seats: totalSeats,
      free_seats: freeSeats,
      price: slot % 2 === 0 ? 1500 : 2500,
      meeting_point: 'Главный вход, столб №3',
      meeting_point_lat: 55.7558,
      meeting_point_lng: 37.6173,
      status: 'scheduled',
    });
  }
}

// ── Helper functions ──

const sendError = (res, status, code, message) => {
  res.status(status).json({ code, message });
};

const getClient = (req) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7);
  // In real app, verify JWT. Here we just check if token exists in users
  for (const user of users.values()) {
    if (user.tokens?.access_token === token) {
      return user;
    }
  }
  return null;
};

// ── Auth endpoints ──

app.post('/auth/request-code', (req, res) => {
  const { phone } = req.body;
  if (!phone || !/^\+[1-9]\d{1,14}$/.test(phone)) {
    return sendError(res, 400, 'bad_request', 'Invalid phone number');
  }

  // Simulate SMS sending
  console.log(`[Mock] SMS code sent to ${phone}: 123456`);

  res.json({
    ttl_seconds: 300,
    resend_after_seconds: 60,
  });
});

app.post('/auth/verify-code', (req, res) => {
  const { phone, code } = req.body;
  if (!phone || !code) {
    return sendError(res, 400, 'bad_request', 'Phone and code required');
  }

  // Accept any 4-6 digit code
  if (!/^\d{4,6}$/.test(code)) {
    return sendError(res, 400, 'bad_request', 'Invalid code format');
  }

  const isNew = !users.has(phone);
  const accessToken = uuidv4();
  const refreshToken = uuidv4();

  if (!users.has(phone)) {
    users.set(phone, {
      phone,
      name: null,
      created_at: new Date().toISOString(),
      loyalty_status: 'novice',
      trips_count: 0,
      points: 0,
      tokens: { access_token: accessToken, refresh_token: refreshToken },
    });
  } else {
    const user = users.get(phone);
    user.tokens = { access_token: accessToken, refresh_token: refreshToken };
  }

  const user = users.get(phone);

  res.json({
    tokens: {
      access_token: accessToken,
      refresh_token: refreshToken,
      token_type: 'Bearer',
      expires_in: 900,
    },
    client: {
      id: uuidv4(),
      phone: user.phone,
      name: user.name,
      created_at: user.created_at,
    },
    is_new: isNew,
  });
});

app.post('/auth/refresh', (req, res) => {
  const { refresh_token } = req.body;
  if (!refresh_token) {
    return sendError(res, 400, 'bad_request', 'refresh_token required');
  }

  // Find user with this refresh token
  let user = null;
  for (const u of users.values()) {
    if (u.tokens?.refresh_token === refresh_token) {
      user = u;
      break;
    }
  }

  if (!user) {
    return sendError(res, 401, 'unauthorized', 'Invalid refresh token');
  }

  const accessToken = uuidv4();
  const newRefreshToken = uuidv4();
  user.tokens = { access_token: accessToken, refresh_token: newRefreshToken };

  res.json({
    access_token: accessToken,
    refresh_token: newRefreshToken,
    token_type: 'Bearer',
    expires_in: 900,
  });
});

app.post('/auth/logout', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }
  client.tokens = null;
  res.status(204).send();
});

app.post('/auth/push-tokens', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  const { token, platform } = req.body;
  if (!token || !platform) {
    return sendError(res, 400, 'bad_request', 'token and platform required');
  }

  pushTokens.set(token, { phone: client.phone, platform });
  res.status(204).send();
});

app.delete('/auth/push-tokens', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  const { token } = req.body;
  if (!token) {
    return sendError(res, 400, 'bad_request', 'token required');
  }

  pushTokens.delete(token);
  res.status(204).send();
});

// ── Slots endpoints ──

app.get('/slots', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  const { route_type, only_available, date_from, date_to, limit = 20, offset = 0 } = req.query;

  let filteredSlots = Array.from(slots.values());

  if (route_type) {
    const types = Array.isArray(route_type) ? route_type : [route_type];
    filteredSlots = filteredSlots.filter(s => types.includes(s.route.type));
  }

  if (only_available === 'true') {
    filteredSlots = filteredSlots.filter(s => s.free_seats > 0);
  }

  if (date_from) {
    const from = new Date(date_from);
    filteredSlots = filteredSlots.filter(s => new Date(s.start_at) >= from);
  }

  if (date_to) {
    const to = new Date(date_to);
    filteredSlots = filteredSlots.filter(s => new Date(s.start_at) <= to);
  }

  // Sort by start_at
  filteredSlots.sort((a, b) => new Date(a.start_at) - new Date(b.start_at));

  const items = filteredSlots.map(({ route, instructor, ...slot }) => ({
    ...slot,
    route: { ...route },
    instructor: { ...instructor },
  }));

  res.json({
    items,
    meta: {
      limit: parseInt(limit),
      offset: parseInt(offset),
      total: items.length,
    },
  });
});

app.get('/slots/:slotId', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  const { slotId } = req.params;
  const slot = slots.get(slotId);

  if (!slot) {
    return sendError(res, 404, 'not_found', 'Slot not found');
  }

  res.json({
    ...slot,
    route: { ...slot.route },
    instructor: { ...slot.instructor },
  });
});

// ── Bookings endpoints ──

app.post('/bookings', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  const idempotencyKey = req.headers['idempotency-key'];
  if (!idempotencyKey) {
    return sendError(res, 400, 'bad_request', 'Idempotency-Key header required');
  }

  const { slot_id, seats_count } = req.body;
  if (!slot_id || !seats_count) {
    return sendError(res, 400, 'bad_request', 'slot_id and seats_count required');
  }

  if (seats_count < 1 || seats_count > 3) {
    return sendError(res, 422, 'unprocessable_entity', 'seats_count must be between 1 and 3');
  }

  const slot = slots.get(slot_id);
  if (!slot) {
    return sendError(res, 404, 'not_found', 'Slot not found');
  }

  if (slot.status === 'cancelled') {
    return sendError(res, 410, 'gone', 'Slot cancelled');
  }

  if (slot.free_seats < seats_count) {
    return sendError(res, 409, 'conflict', 'slot_full');
  }

  // Check for double booking
  const existingBooking = Array.from(bookings.values()).find(
    b => b.client_phone === client.phone && b.slot_id === slot_id && b.status === 'active'
  );
  if (existingBooking) {
    return sendError(res, 409, 'conflict', 'double_booking');
  }

  const bookingId = uuidv4();
  const priceTotal = slot.price * seats_count;
  const isFirstBooking = Array.from(bookings.values()).filter(
    b => b.client_phone === client.phone && b.status === 'active'
  ).length === 0;

  const booking = {
    id: bookingId,
    slot_id,
    client_id: uuidv4(),
    client_phone: client.phone,
    seats_count,
    status: 'active',
    price_total: priceTotal,
    created_at: new Date().toISOString(),
    cancelled_at: null,
    cancellation_reason: null,
    slot: {
      ...slot,
      route: { ...slot.route },
      instructor: { ...slot.instructor },
    },
  };

  bookings.set(bookingId, booking);

  // Update slot free seats
  slot.free_seats -= seats_count;

  // Update user stats
  if (client.trips_count === undefined) client.trips_count = 0;
  if (client.points === undefined) client.points = 0;

  res.status(201).json({
    ...booking,
    is_first_booking: isFirstBooking,
    reminder_hours: [24],
  });
});

app.get('/bookings', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  const { status } = req.query;
  let filtered = Array.from(bookings.values()).filter(b => b.client_phone === client.phone);

  if (status) {
    const statuses = Array.isArray(status) ? status : [status];
    filtered = filtered.filter(b => statuses.includes(b.status));
  }

  filtered.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const items = filtered.map(({ slot, ...booking }) => ({
    ...booking,
    slot: slot ? {
      ...slot,
      route: { ...slot.route },
      instructor: { ...slot.instructor },
    } : undefined,
  }));

  res.json({
    items,
    meta: {
      limit: 20,
      offset: 0,
      total: items.length,
    },
  });
});

app.get('/bookings/:bookingId', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  const { bookingId } = req.params;
  const booking = bookings.get(bookingId);

  if (!booking) {
    return sendError(res, 404, 'not_found', 'Booking not found');
  }

  if (booking.client_phone !== client.phone) {
    return sendError(res, 403, 'forbidden', 'Access denied');
  }

  res.json({
    ...booking,
    slot: booking.slot ? {
      ...booking.slot,
      route: { ...booking.slot.route },
      instructor: { ...booking.slot.instructor },
    } : undefined,
  });
});

app.post('/bookings/:bookingId/cancel', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  const { bookingId } = req.params;
  const booking = bookings.get(bookingId);

  if (!booking) {
    return sendError(res, 404, 'not_found', 'Booking not found');
  }

  if (booking.client_phone !== client.phone) {
    return sendError(res, 403, 'forbidden', 'Access denied');
  }

  if (booking.status !== 'active') {
    return sendError(res, 409, 'conflict', 'Booking already cancelled');
  }

  const slotStart = new Date(booking.slot.start_at);
  const hoursUntilStart = (slotStart - new Date()) / (1000 * 60 * 60);

  if (hoursUntilStart < 5) {
    return sendError(res, 422, 'unprocessable_entity', 'late_cancel');
  }

  booking.status = 'cancelled';
  booking.cancelled_at = new Date().toISOString();
  booking.cancellation_reason = null;

  // Free up seats
  const slot = slots.get(booking.slot_id);
  if (slot) {
    slot.free_seats += booking.seats_count;
  }

  res.json({
    ...booking,
    slot: booking.slot ? {
      ...booking.slot,
      route: { ...booking.slot.route },
      instructor: { ...booking.slot.instructor },
    } : undefined,
  });
});

// ── Profile endpoints ──

app.get('/profile', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  res.json({
    id: uuidv4(),
    phone: client.phone,
    name: client.name,
    created_at: client.created_at,
    loyalty_status: client.loyalty_status || 'novice',
    trips_count: client.trips_count || 0,
    points: client.points || 0,
  });
});

app.patch('/profile', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  const { name } = req.body;
  if (!name) {
    return sendError(res, 400, 'bad_request', 'name required');
  }

  client.name = name;

  res.json({
    id: uuidv4(),
    phone: client.phone,
    name: client.name,
    created_at: client.created_at,
  });
});

app.delete('/profile', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  // Cancel all active bookings
  for (const booking of bookings.values()) {
    if (booking.client_phone === client.phone && booking.status === 'active') {
      booking.status = 'cancelled';
      booking.cancelled_at = new Date().toISOString();
      booking.cancellation_reason = 'Account deleted';

      const slot = slots.get(booking.slot_id);
      if (slot) {
        slot.free_seats += booking.seats_count;
      }
    }
  }

  users.delete(client.phone);
  res.status(204).send();
});

app.post('/profile/phone/request-code', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  const { new_phone } = req.body;
  if (!new_phone || !/^\+[1-9]\d{1,14}$/.test(new_phone)) {
    return sendError(res, 400, 'bad_request', 'Invalid phone number');
  }

  console.log(`[Mock] SMS code sent to ${new_phone}: 654321`);

  res.json({
    ttl_seconds: 300,
    resend_after_seconds: 60,
  });
});

app.post('/profile/phone/confirm', (req, res) => {
  const client = getClient(req);
  if (!client) {
    return sendError(res, 401, 'unauthorized', 'Not authenticated');
  }

  const { new_phone, code } = req.body;
  if (!new_phone || !code || !/^\d{4,6}$/.test(code)) {
    return sendError(res, 400, 'bad_request', 'Invalid request');
  }

  // Check if phone already exists
  if (users.has(new_phone)) {
    return sendError(res, 409, 'conflict', 'Phone already registered');
  }

  // Update phone
  const user = users.get(client.phone);
  users.delete(client.phone);
  user.phone = new_phone;
  users.set(new_phone, user);

  res.json({
    id: uuidv4(),
    phone: new_phone,
    name: user.name,
    created_at: user.created_at,
  });
});

// ── Start server ──

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`[Mock] Apex Karting API server running on http://localhost:${PORT}`);
  console.log(`[Mock] Test phone: +79991234567, code: 123456`);
});