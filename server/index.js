import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import db, { initDatabase, hashPassword } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');

initDatabase();

const app = express();
const PORT = process.env.PORT || 3001;
const TOKEN_SECRET = process.env.SAHA_TOKEN_SECRET || 'saha-guest-house-secret-2026';

app.use(cors());
app.use(express.json());

// Helper for signed admin tokens
function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [data, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  if (sig !== expected) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function requireAdmin(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  const user = verifyToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Unauthorized. Please sign in as admin.' });
  }
  req.admin = user;
  next();
}

function generateCode(prefix) {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `#${prefix}-${num}`;
}

// ---------- PUBLIC SETTINGS & OFFERS ----------
app.get('/api/settings', (_req, res) => {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const obj = {};
  for (const r of rows) obj[r.key] = r.value;
  res.json(obj);
});

app.get('/api/offers', (_req, res) => {
  const rows = db.prepare('SELECT * FROM offers WHERE is_active = 1 ORDER BY id ASC').all();
  res.json(rows);
});

// ---------- ROOMS & AVAILABILITY ----------
app.get('/api/rooms', (req, res) => {
  const { checkIn, checkOut, guests, type } = req.query;
  let rooms = db.prepare('SELECT * FROM rooms ORDER BY room_number ASC').all();

  if (type && type !== 'All') {
    rooms = rooms.filter((r) => r.room_type.toLowerCase() === String(type).toLowerCase());
  }
  if (guests) {
    const g = Number(guests);
    if (!Number.isNaN(g)) rooms = rooms.filter((r) => r.max_guests >= g);
  }

  // Filter out rooms booked on overlapping dates when checkIn & checkOut provided
  if (checkIn && checkOut) {
    const overlapping = db
      .prepare(
        `SELECT room_id FROM room_bookings
         WHERE status IN ('Confirmed', 'Checked-In')
           AND check_in < ? AND check_out > ?`
      )
      .all(String(checkOut), String(checkIn))
      .map((b) => b.room_id);

    rooms = rooms.map((r) => ({
      ...r,
      isAvailableForDates: !overlapping.includes(r.id) && r.status !== 'Maintenance',
    }));
  } else {
    rooms = rooms.map((r) => ({
      ...r,
      isAvailableForDates: r.status === 'Available',
    }));
  }

  res.json(rooms);
});

// Public booking creation
app.post('/api/bookings', (req, res) => {
  try {
    const {
      room_id,
      guest_name,
      guest_phone,
      guest_email = '',
      check_in,
      check_out,
      guests_count = 2,
      special_requests = '',
    } = req.body;

    if (!room_id || !guest_name || !guest_phone || !check_in || !check_out) {
      return res.status(400).json({ error: 'Missing required booking fields.' });
    }

    const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(Number(room_id));
    if (!room) return res.status(404).json({ error: 'Room not found.' });

    const overlap = db
      .prepare(
        `SELECT id FROM room_bookings
         WHERE room_id = ? AND status IN ('Confirmed', 'Checked-In')
           AND check_in < ? AND check_out > ?`
      )
      .get(room.id, check_out, check_in);

    if (overlap) {
      return res.status(409).json({ error: `Room ${room.room_number} is already booked for these dates.` });
    }

    const d1 = new Date(check_in);
    const d2 = new Date(check_out);
    const nights = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000));
    const total_amount = nights * room.price_per_night;
    const booking_code = generateCode('BK');

    const result = db
      .prepare(
        `INSERT INTO room_bookings
         (booking_code, room_id, room_number, room_type, guest_name, guest_phone, guest_email, check_in, check_out, guests_count, nights, total_amount, special_requests, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed')`
      )
      .run(
        booking_code,
        room.id,
        room.room_number,
        room.room_type,
        guest_name,
        guest_phone,
        guest_email,
        check_in,
        check_out,
        Number(guests_count),
        nights,
        total_amount,
        special_requests
      );

    // If check-in is today, reflect status note nicely without forcing check-in until arrival
    const created = db.prepare('SELECT * FROM room_bookings WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- TABLE RESERVATIONS ----------
app.post('/api/reservations', (req, res) => {
  try {
    const {
      guest_name,
      guest_phone,
      reservation_date,
      time_slot,
      guests_count = 2,
      table_number,
      occasion = '',
    } = req.body;

    if (!guest_name || !guest_phone || !reservation_date || !time_slot) {
      return res.status(400).json({ error: 'Please provide name, phone, date, and time slot.' });
    }

    const assignedTable = table_number || `Table ${Math.floor(1 + Math.random() * 14)}`;
    const reservation_code = generateCode('TBL');

    const result = db
      .prepare(
        `INSERT INTO table_reservations
         (reservation_code, guest_name, guest_phone, reservation_date, time_slot, guests_count, table_number, occasion, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed')`
      )
      .run(
        reservation_code,
        guest_name,
        guest_phone,
        reservation_date,
        time_slot,
        Number(guests_count),
        assignedTable,
        occasion
      );

    const created = db.prepare('SELECT * FROM table_reservations WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- RESTAURANT MENU & ORDERS ----------
app.get('/api/menu', (req, res) => {
  const { category, all } = req.query;
  let items = all === 'true'
    ? db.prepare('SELECT * FROM menu_items ORDER BY is_popular DESC, id ASC').all()
    : db.prepare('SELECT * FROM menu_items WHERE is_available = 1 ORDER BY is_popular DESC, id ASC').all();

  if (category && category !== 'All Dishes') {
    items = items.filter((i) => i.category === category);
  }
  res.json(items);
});

app.post('/api/orders', (req, res) => {
  try {
    const {
      order_type,
      customer_name,
      customer_phone,
      delivery_address = '',
      pickup_time = '',
      table_number = '',
      room_number = '',
      items = [],
      notes = '',
    } = req.body;

    if (!order_type || !customer_name || !customer_phone || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Order type, customer details, and at least one dish are required.' });
    }

    let source_label = 'Counter';
    if (order_type === 'Dine-In') source_label = table_number ? `Table ${String(table_number).replace(/^Table\s*/i, '')}` : 'Table 1';
    else if (order_type === 'Room Service') source_label = room_number ? `Room ${String(room_number).replace(/^Room\s*/i, '')}` : 'Room 101';
    else if (order_type === 'Home Delivery') source_label = 'Delivery';
    else if (order_type === 'Takeaway') source_label = 'Pickup';

    let subtotal = 0;
    const summaryParts = [];
    for (const item of items) {
      const qty = Number(item.qty || 1);
      const price = Number(item.price || 0);
      subtotal += qty * price;
      summaryParts.push(`${qty}x ${item.name}`);
    }

    const tax = Math.round(subtotal * 0.05);
    const deliveryFee = order_type === 'Home Delivery' ? 40 : 0;
    const total_amount = subtotal + tax + deliveryFee;
    const order_code = generateCode('ORD');

    const result = db
      .prepare(
        `INSERT INTO food_orders
         (order_code, order_type, source_label, customer_name, customer_phone, delivery_address, pickup_time, table_number, room_number, items_json, items_summary, subtotal, tax, total_amount, status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Preparing', ?)`
      )
      .run(
        order_code,
        order_type,
        source_label,
        customer_name,
        customer_phone,
        delivery_address,
        pickup_time,
        table_number,
        room_number,
        JSON.stringify(items),
        summaryParts.join(', '),
        subtotal,
        tax + deliveryFee,
        total_amount,
        notes
      );

    const created = db.prepare('SELECT * FROM food_orders WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ---------- GUEST LOOKUP ("My Bookings & Orders") ----------
app.get('/api/my-records', (req, res) => {
  const query = String(req.query.q || '').trim();
  if (!query) {
    // Return recent sample or empty
    return res.json({ bookings: [], reservations: [], orders: [] });
  }
  const like = `%${query}%`;
  const bookings = db
    .prepare(
      `SELECT * FROM room_bookings
       WHERE booking_code LIKE ? OR guest_phone LIKE ? OR guest_name LIKE ?
       ORDER BY id DESC`
    )
    .all(like, like, like);

  const reservations = db
    .prepare(
      `SELECT * FROM table_reservations
       WHERE reservation_code LIKE ? OR guest_phone LIKE ? OR guest_name LIKE ?
       ORDER BY id DESC`
    )
    .all(like, like, like);

  const orders = db
    .prepare(
      `SELECT * FROM food_orders
       WHERE order_code LIKE ? OR customer_phone LIKE ? OR customer_name LIKE ?
       ORDER BY id DESC`
    )
    .all(like, like, like);

  res.json({ bookings, reservations, orders });
});

// ---------- CONTACT INQUIRIES ----------
app.post('/api/inquiries', (req, res) => {
  const { name, phone, email = '', subject = 'General Inquiry', message } = req.body;
  if (!name || !phone || !message) {
    return res.status(400).json({ error: 'Name, phone, and message are required.' });
  }
  const r = db
    .prepare('INSERT INTO inquiries (name, phone, email, subject, message) VALUES (?, ?, ?, ?, ?)')
    .run(name, phone, email, subject, message);
  res.status(201).json(db.prepare('SELECT * FROM inquiries WHERE id = ?').get(r.lastInsertRowid));
});

// ---------- ADMIN AUTH ----------
app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body;
  const user = db.prepare('SELECT * FROM admin_users WHERE username = ?').get(username);
  if (!user || user.password_hash !== hashPassword(password || '')) {
    return res.status(401).json({ error: 'Invalid username or password.' });
  }
  const token = signToken({
    id: user.id,
    username: user.username,
    full_name: user.full_name,
    role: user.role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  });
  res.json({
    token,
    user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role },
  });
});

app.get('/api/admin/me', requireAdmin, (req, res) => {
  res.json({ user: req.admin });
});

// ---------- ADMIN DASHBOARD OVERVIEW & CRUD ----------
app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const rooms = db.prepare('SELECT * FROM rooms ORDER BY room_number ASC').all();
  const orders = db.prepare('SELECT * FROM food_orders ORDER BY id DESC').all();
  const bookings = db.prepare('SELECT * FROM room_bookings ORDER BY id DESC').all();
  const reservations = db.prepare('SELECT * FROM table_reservations ORDER BY id DESC').all();
  const inquiries = db.prepare('SELECT * FROM inquiries ORDER BY id DESC').all();

  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter((r) => r.status === 'Occupied').length;
  const availableRooms = rooms.filter((r) => r.status === 'Available').length;
  const cleaningRooms = rooms.filter((r) => r.status === 'Cleaning').length;

  const activeKitchenOrders = orders.filter((o) => o.status === 'Preparing' || o.status === 'Ready');
  const preparingCount = orders.filter((o) => o.status === 'Preparing').length;
  const readyCount = orders.filter((o) => o.status === 'Ready').length;

  const pendingDeliveries = orders.filter(
    (o) => o.order_type === 'Home Delivery' && !['Delivered', 'Completed', 'Cancelled'].includes(o.status)
  );
  const outForDeliveryCount = pendingDeliveries.filter((o) => o.status === 'Out for Delivery').length;
  const dispatchingCount = pendingDeliveries.length - outForDeliveryCount;

  const foodRevenue = orders
    .filter((o) => o.status !== 'Cancelled')
    .reduce((acc, o) => acc + Number(o.total_amount || 0), 0);
  const roomRevenue = bookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((acc, b) => acc + Number(b.total_amount || 0), 0);

  // Baseline daily operational revenue + live bookings/orders
  const todayRevenue = foodRevenue + roomRevenue;

  res.json({
    kpis: {
      todayRevenue,
      foodRevenue,
      roomRevenue,
      totalRooms,
      occupiedRooms,
      availableRooms,
      cleaningRooms,
      occupancyRate: totalRooms ? Math.round((occupiedRooms / totalRooms) * 100) : 0,
      liveKitchenOrders: activeKitchenOrders.length,
      preparingCount,
      readyCount,
      pendingDeliveries: pendingDeliveries.length,
      outForDeliveryCount,
      dispatchingCount,
    },
    rooms,
    orders,
    bookings,
    reservations,
    inquiries,
  });
});

// Update room status
app.patch('/api/admin/rooms/:id', requireAdmin, (req, res) => {
  const { status, status_note, price_per_night, room_type } = req.body;
  const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(Number(req.params.id));
  if (!room) return res.status(404).json({ error: 'Room not found' });

  const newStatus = status ?? room.status;
  const newNote = status_note ?? (newStatus === 'Available' ? 'Ready' : newStatus === 'Cleaning' ? '15 mins left' : 'In-House Guest');
  const newPrice = price_per_night !== undefined ? Number(price_per_night) : room.price_per_night;
  const newType = room_type ?? room.room_type;

  db.prepare('UPDATE rooms SET status = ?, status_note = ?, price_per_night = ?, room_type = ? WHERE id = ?').run(
    newStatus,
    newNote,
    newPrice,
    newType,
    room.id
  );
  res.json(db.prepare('SELECT * FROM rooms WHERE id = ?').get(room.id));
});

// Update booking status (also updates room occupancy automatically!)
app.patch('/api/admin/bookings/:id', requireAdmin, (req, res) => {
  const { status } = req.body;
  const booking = db.prepare('SELECT * FROM room_bookings WHERE id = ?').get(Number(req.params.id));
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  db.prepare('UPDATE room_bookings SET status = ? WHERE id = ?').run(status, booking.id);

  if (status === 'Checked-In') {
    db.prepare('UPDATE rooms SET status = ?, status_note = ? WHERE id = ?').run('Occupied', `Guest: ${booking.guest_name}`, booking.room_id);
  } else if (status === 'Checked-Out') {
    db.prepare('UPDATE rooms SET status = ?, status_note = ? WHERE id = ?').run('Cleaning', '15 mins left', booking.room_id);
  } else if (status === 'Cancelled') {
    db.prepare('UPDATE rooms SET status = ?, status_note = ? WHERE id = ?').run('Available', 'Ready', booking.room_id);
  }

  res.json(db.prepare('SELECT * FROM room_bookings WHERE id = ?').get(booking.id));
});

// Update table reservation status
app.patch('/api/admin/reservations/:id', requireAdmin, (req, res) => {
  const { status, table_number } = req.body;
  const r = db.prepare('SELECT * FROM table_reservations WHERE id = ?').get(Number(req.params.id));
  if (!r) return res.status(404).json({ error: 'Reservation not found' });

  db.prepare('UPDATE table_reservations SET status = ?, table_number = ? WHERE id = ?').run(
    status ?? r.status,
    table_number ?? r.table_number,
    r.id
  );
  res.json(db.prepare('SELECT * FROM table_reservations WHERE id = ?').get(r.id));
});

// Update food order status
app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const { status } = req.body;
  const order = db.prepare('SELECT * FROM food_orders WHERE id = ?').get(Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found' });

  db.prepare('UPDATE food_orders SET status = ? WHERE id = ?').run(status, order.id);
  res.json(db.prepare('SELECT * FROM food_orders WHERE id = ?').get(order.id));
});

// Menu Management CRUD
app.post('/api/admin/menu', requireAdmin, (req, res) => {
  const { name, category, description, price, is_veg = 1, prep_time = '20 mins', image_url = '/images/dish-biryani.png', is_popular = 0 } = req.body;
  if (!name || !category || !price) return res.status(400).json({ error: 'Name, category, and price are required.' });

  const r = db
    .prepare(
      `INSERT INTO menu_items (name, category, description, price, is_veg, rating, prep_time, image_url, is_popular, is_available)
       VALUES (?, ?, ?, ?, ?, 4.8, ?, ?, ?, 1)`
    )
    .run(name, category, description || '', Number(price), is_veg ? 1 : 0, prep_time, image_url, is_popular ? 1 : 0);

  res.status(201).json(db.prepare('SELECT * FROM menu_items WHERE id = ?').get(r.lastInsertRowid));
});

app.patch('/api/admin/menu/:id', requireAdmin, (req, res) => {
  const item = db.prepare('SELECT * FROM menu_items WHERE id = ?').get(Number(req.params.id));
  if (!item) return res.status(404).json({ error: 'Menu item not found' });

  const { name, category, description, price, is_veg, prep_time, image_url, is_popular, is_available } = req.body;
  db.prepare(
    `UPDATE menu_items
     SET name = ?, category = ?, description = ?, price = ?, is_veg = ?, prep_time = ?, image_url = ?, is_popular = ?, is_available = ?
     WHERE id = ?`
  ).run(
    name ?? item.name,
    category ?? item.category,
    description ?? item.description,
    price !== undefined ? Number(price) : item.price,
    is_veg !== undefined ? (is_veg ? 1 : 0) : item.is_veg,
    prep_time ?? item.prep_time,
    image_url ?? item.image_url,
    is_popular !== undefined ? (is_popular ? 1 : 0) : item.is_popular,
    is_available !== undefined ? (is_available ? 1 : 0) : item.is_available,
    item.id
  );
  res.json(db.prepare('SELECT * FROM menu_items WHERE id = ?').get(item.id));
});

app.delete('/api/admin/menu/:id', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM menu_items WHERE id = ?').run(Number(req.params.id));
  res.json({ deleted: true });
});

// Settings Update
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const entries = Object.entries(req.body || {});
  const upsert = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value');
  for (const [k, v] of entries) {
    if (typeof v === 'string' || typeof v === 'number') {
      upsert.run(k, String(v));
    }
  }
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const obj = {};
  for (const r of rows) obj[r.key] = r.value;
  res.json(obj);
});

// Inquiry status update
app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
  db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(req.body.status || 'Resolved', Number(req.params.id));
  res.json(db.prepare('SELECT * FROM inquiries WHERE id = ?').get(Number(req.params.id)));
});

// Serve built frontend in production if dist exists
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Saha Guest House server listening on http://localhost:${PORT}`);
});
