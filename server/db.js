import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.DB_PATH || path.join(__dirname, 'saha_guesthouse.sqlite');
const dbDir = path.dirname(dbPath);

if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Super Admin'
    );

    CREATE TABLE IF NOT EXISTS rooms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      room_number TEXT UNIQUE NOT NULL,
      room_type TEXT NOT NULL,
      floor INTEGER NOT NULL,
      price_per_night REAL NOT NULL,
      max_guests INTEGER NOT NULL DEFAULT 2,
      bed_type TEXT NOT NULL DEFAULT 'King Bed',
      size_sqft INTEGER NOT NULL DEFAULT 320,
      amenities TEXT NOT NULL DEFAULT 'Wi-Fi,AC,Breakfast,Smart TV',
      description TEXT NOT NULL,
      image_url TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Available',
      status_note TEXT NOT NULL DEFAULT 'Ready'
    );

    CREATE TABLE IF NOT EXISTS room_bookings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_code TEXT UNIQUE NOT NULL,
      room_id INTEGER NOT NULL,
      room_number TEXT NOT NULL,
      room_type TEXT NOT NULL,
      guest_name TEXT NOT NULL,
      guest_phone TEXT NOT NULL,
      guest_email TEXT DEFAULT '',
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      guests_count INTEGER NOT NULL DEFAULT 2,
      nights INTEGER NOT NULL DEFAULT 1,
      total_amount REAL NOT NULL,
      special_requests TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Confirmed',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
      FOREIGN KEY (room_id) REFERENCES rooms(id)
    );

    CREATE TABLE IF NOT EXISTS table_reservations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reservation_code TEXT UNIQUE NOT NULL,
      guest_name TEXT NOT NULL,
      guest_phone TEXT NOT NULL,
      reservation_date TEXT NOT NULL,
      time_slot TEXT NOT NULL,
      guests_count INTEGER NOT NULL DEFAULT 2,
      table_number TEXT NOT NULL DEFAULT 'Table 1',
      occasion TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Confirmed',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS menu_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      description TEXT NOT NULL,
      price REAL NOT NULL,
      is_veg INTEGER NOT NULL DEFAULT 1,
      rating REAL NOT NULL DEFAULT 4.8,
      prep_time TEXT NOT NULL DEFAULT '20 mins',
      image_url TEXT NOT NULL,
      is_popular INTEGER NOT NULL DEFAULT 0,
      is_available INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS food_orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT UNIQUE NOT NULL,
      order_type TEXT NOT NULL,
      source_label TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      delivery_address TEXT DEFAULT '',
      pickup_time TEXT DEFAULT '',
      table_number TEXT DEFAULT '',
      room_number TEXT DEFAULT '',
      items_json TEXT NOT NULL,
      items_summary TEXT NOT NULL,
      subtotal REAL NOT NULL,
      tax REAL NOT NULL DEFAULT 0,
      total_amount REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'Preparing',
      notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS offers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      badge TEXT NOT NULL,
      code TEXT NOT NULL,
      description TEXT NOT NULL,
      discount_text TEXT NOT NULL,
      valid_until TEXT NOT NULL,
      image_url TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS inquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New',
      created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  const adminCount = db.prepare('SELECT COUNT(*) as c FROM admin_users').get().c;
  if (adminCount === 0) {
    db.prepare(
      'INSERT INTO admin_users (username, password_hash, full_name, role) VALUES (?, ?, ?, ?)'
    ).run('admin', hashPassword('saha@2026'), 'Admin Manager', 'Super Admin');
  }

  const settingsCount = db.prepare('SELECT COUNT(*) as c FROM settings').get().c;
  if (settingsCount === 0) {
    const defaults = [
      ['brandName', 'SAHA GUEST HOUSE'],
      ['brandSubtitle', 'Guest House & Restaurant'],
      ['phone', '+91 98300 45678'],
      ['whatsapp', '919830045678'],
      ['email', 'reservations@sahaguesthouse.com'],
      ['address', '24 Park Street Enclave, Ballygunge, Kolkata 700019'],
      ['checkInTime', '12:00 PM'],
      ['checkOutTime', '11:00 AM'],
      ['gstPercent', '5'],
      ['deliveryFee', '40'],
    ];
    const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    for (const [k, v] of defaults) insertSetting.run(k, v);
  }

  const roomCount = db.prepare('SELECT COUNT(*) as c FROM rooms').get().c;
  if (roomCount === 0) {
    const roomsSeed = [
      // Floor 1
      ['101', 'Deluxe', 1, 4500, 2, 'King Bed', 360, 'Wi-Fi,AC,Breakfast,Balcony,Smart TV', 'Sunlit deluxe sanctuary with private balcony and handcrafted teak furnishings.', '/images/room-deluxe.jpg', 'Occupied', 'Checkout: 12:00 PM'],
      ['102', 'Standard', 1, 3999, 2, 'Queen Bed', 280, 'Wi-Fi,AC,Breakfast,Smart TV', 'Serene queen room designed for restful business and leisure stays.', '/images/room-standard.jpg', 'Available', 'Ready'],
      ['103', 'Suite', 1, 6800, 3, 'King Bed + Sofa', 520, 'Wi-Fi,AC,Breakfast,Living Area,Bathtub', 'Spacious corner suite featuring a plush lounge and curated artisan decor.', '/images/room-suite.jpg', 'Cleaning', '15 mins left'],
      ['104', 'Deluxe', 1, 4500, 2, 'King Bed', 360, 'Wi-Fi,AC,Breakfast,Balcony,Smart TV', 'Garden-facing deluxe room with plush bedding and warm ambient lighting.', '/images/room-deluxe.jpg', 'Occupied', 'In-House Guest'],
      ['105', 'Executive', 1, 5500, 2, 'King Bed', 410, 'Wi-Fi,AC,Breakfast,Work Desk,Minibar', 'Executive haven tailored with ergonomic workspace and complimentary dining credit.', '/images/room-deluxe.jpg', 'Occupied', 'Checkout: 11:00 AM'],
      // Floor 2
      ['201', 'Deluxe', 2, 4500, 2, 'King Bed', 360, 'Wi-Fi,AC,Breakfast,Balcony,Smart TV', 'Elevated deluxe room overlooking the courtyard palms.', '/images/room-deluxe.jpg', 'Available', 'Ready'],
      ['202', 'Suite', 2, 6800, 3, 'King Bed + Lounge', 520, 'Wi-Fi,AC,Breakfast,Living Area,Minibar', 'Signature Saha Suite with separate dining nook and 24-hour room service.', '/images/room-suite.jpg', 'Occupied', 'In-House Guest'],
      ['203', 'Standard', 2, 3999, 2, 'Queen Bed', 280, 'Wi-Fi,AC,Breakfast,Smart TV', 'Cozy minimalist guest room with acoustic privacy and rain shower.', '/images/room-standard.jpg', 'Cleaning', '20 mins left'],
      ['204', 'Family Suite', 2, 8500, 4, '2 Queen Beds', 650, 'Wi-Fi,AC,Breakfast,2 Bedrooms,Dining', 'Expansive family residence ideal for group getaways and celebrations.', '/images/room-suite.jpg', 'Available', 'Ready'],
      ['205', 'Executive', 2, 5500, 2, 'King Bed', 410, 'Wi-Fi,AC,Breakfast,Work Desk,Minibar', 'Refined executive suite with espresso bar and high-speed fiber Wi-Fi.', '/images/room-deluxe.jpg', 'Occupied', 'Checkout: 12:00 PM'],
      // Floor 3
      ['301', 'Deluxe', 3, 4500, 2, 'King Bed', 360, 'Wi-Fi,AC,Breakfast,Balcony', 'Upper floor quiet deluxe suite with warm walnut accents.', '/images/room-deluxe.jpg', 'Occupied', 'In-House Guest'],
      ['302', 'Standard', 3, 3999, 2, 'Queen Bed', 280, 'Wi-Fi,AC,Breakfast,Smart TV', 'Bright boutique room with crisp linen and complimentary morning tea.', '/images/room-standard.jpg', 'Available', 'Ready'],
      ['303', 'Executive', 3, 5500, 2, 'King Bed', 410, 'Wi-Fi,AC,Breakfast,Work Desk', 'Quiet executive floor room with curated artwork and rain shower.', '/images/room-deluxe.jpg', 'Occupied', 'In-House Guest'],
      ['304', 'Suite', 3, 6800, 3, 'King Bed + Lounge', 520, 'Wi-Fi,AC,Breakfast,Living Area,Bathtub', 'Heritage-inspired luxury suite with sunlit terrace doors.', '/images/room-suite.jpg', 'Occupied', 'In-House Guest'],
      ['305', 'Family Suite', 3, 8500, 4, '2 Queen Beds', 650, 'Wi-Fi,AC,Breakfast,2 Bedrooms,Lounge', 'Connected two-bay family suite with private dining table.', '/images/room-suite.jpg', 'Cleaning', '10 mins left'],
      // Floor 4
      ['401', 'Standard', 4, 3999, 2, 'Queen Bed', 280, 'Wi-Fi,AC,Breakfast', 'Top-floor serene room with soft morning sunlight.', '/images/room-standard.jpg', 'Available', 'Ready'],
      ['402', 'Deluxe', 4, 4500, 2, 'King Bed', 360, 'Wi-Fi,AC,Breakfast,Balcony', 'Top-floor deluxe sanctuary with private sit-out.', '/images/room-deluxe.jpg', 'Occupied', 'In-House Guest'],
      ['403', 'Executive', 4, 5500, 2, 'King Bed', 410, 'Wi-Fi,AC,Breakfast,Work Desk', 'Executive room with panoramic skyline window.', '/images/room-deluxe.jpg', 'Occupied', 'In-House Guest'],
      ['404', 'Suite', 4, 6800, 3, 'King Bed + Lounge', 520, 'Wi-Fi,AC,Breakfast,Living Area', 'Penthouse level suite with bespoke hospitality service.', '/images/room-suite.jpg', 'Occupied', 'In-House Guest'],
      ['405', 'Deluxe', 4, 4500, 2, 'King Bed', 360, 'Wi-Fi,AC,Breakfast,Balcony', 'Quiet deluxe room with handcrafted wooden decor.', '/images/room-deluxe.jpg', 'Occupied', 'In-House Guest'],
      // Floor 5
      ['501', 'Standard', 5, 3999, 2, 'Queen Bed', 280, 'Wi-Fi,AC,Breakfast', 'Terrace-level cozy standard room.', '/images/room-standard.jpg', 'Available', 'Ready'],
      ['502', 'Deluxe', 5, 4500, 2, 'King Bed', 360, 'Wi-Fi,AC,Breakfast,Balcony', 'Terrace-level deluxe suite.', '/images/room-deluxe.jpg', 'Occupied', 'In-House Guest'],
      ['503', 'Executive', 5, 5500, 2, 'King Bed', 410, 'Wi-Fi,AC,Breakfast,Work Desk', 'Terrace-level executive chamber.', '/images/room-deluxe.jpg', 'Occupied', 'In-House Guest'],
      ['504', 'Family Suite', 5, 8800, 4, '2 King Beds', 680, 'Wi-Fi,AC,Breakfast,Terrace,Lounge', 'Signature Rooftop Family Residence with private terrace view.', '/images/room-suite.jpg', 'Occupied', 'In-House Guest'],
    ];

    const insertRoom = db.prepare(`
      INSERT INTO rooms (room_number, room_type, floor, price_per_night, max_guests, bed_type, size_sqft, amenities, description, image_url, status, status_note)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const r of roomsSeed) insertRoom.run(...r);
  }

  const menuCount = db.prepare('SELECT COUNT(*) as c FROM menu_items').get().c;
  if (menuCount === 0) {
    const menuSeed = [
      ['Awadhi Mutton Biryani', 'Biryani', 'Slow-cooked dum mutton layered with aged saffron basmati rice, caramelized onions, and served with burani raita.', 480, 0, 4.9, '25 mins', '/images/dish-biryani.jpg', 1, 1],
      ['Paneer Lababdar Thali', 'Thali', 'Royal vegetarian platter featuring rich Paneer Lababdar, Dal Makhani, Jeera Rice, 2 Butter Naans, salad, and dessert.', 340, 1, 4.8, '20 mins', '/images/dish-thali.jpg', 1, 1],
      ['Butter Chicken & Garlic Naan', 'Chef Specials', 'Char-grilled chicken tikka simmered in velvety tomato makhani gravy, paired with 2 flaky garlic butter naans.', 390, 0, 4.8, '20 mins', '/images/dish-butter-chicken.jpg', 1, 1],
      ['Smoky Tandoori Chicken', 'Chef Specials', 'Half spring chicken marinated overnight in hung curd and Kashmiri spices, roasted in clay tandoor with mint chutney.', 450, 0, 4.9, '25 mins', '/images/dish-tandoori.jpg', 1, 1],
      ['Saha Royal Non-Veg Thali', 'Thali', 'Complete feast with Butter Chicken, Mutton Kosha, Dal Fry, Pulao, 2 Tandoori Rotis, papad, and Gulab Jamun.', 460, 0, 4.9, '25 mins', '/images/dish-thali.jpg', 1, 1],
      ['Subz Dum Biryani', 'Biryani', 'Aromatic garden vegetables and paneer cooked on dum with saffron basmati rice, rose water, and roasted cashews.', 320, 1, 4.7, '20 mins', '/images/dish-biryani.jpg', 0, 1],
      ['Paneer Tikka Shashlik', 'Tandoor & Starters', 'Cottage cheese cubes marinated in mustard and ajwain, skewered with bell peppers and charred in the tandoor.', 310, 1, 4.7, '18 mins', '/images/dish-tandoori.jpg', 0, 1],
      ['Saffron Gulab Jamun', 'Desserts', 'Warm melt-in-mouth khoya dumplings steeped in cardamom-saffron syrup, topped with slivered pistachios.', 160, 1, 4.9, '10 mins', '/images/dish-dessert.jpg', 1, 1],
      ['Club Sandwich & Artisan Coffee', 'Chef Specials', 'Triple-decker grilled gourmet sandwich with herbed fries and freshly brewed espresso cappuccino.', 290, 1, 4.6, '15 mins', '/images/exp-takeaway.jpg', 0, 1],
      ['Kesar Badam Lassi', 'Beverages', 'Chilled hand-churned yogurt lassi infused with saffron strands, crushed almonds, and cardamom.', 140, 1, 4.8, '8 mins', '/images/dish-dessert.jpg', 0, 1],
    ];

    const insertMenu = db.prepare(`
      INSERT INTO menu_items (name, category, description, price, is_veg, rating, prep_time, image_url, is_popular, is_available)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const m of menuSeed) insertMenu.run(...m);
  }

  const bookingsCount = db.prepare('SELECT COUNT(*) as c FROM room_bookings').get().c;
  if (bookingsCount === 0) {
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const dayAfter = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

    const bookingsSeed = [
      ['#BK-1041', 1, '101', 'Deluxe', 'Arjun Mehta', '+91 98301 11223', 'arjun.mehta@example.com', today, tomorrow, 2, 1, 4500, 'Late checkout requested', 'Checked-In'],
      ['#BK-1042', 7, '202', 'Suite', 'Priya Sen', '+91 98302 44556', 'priya.sen@example.com', today, dayAfter, 2, 2, 13600, 'Anniversary flower decor', 'Checked-In'],
      ['#BK-1043', 5, '105', 'Executive', 'Rohan Kapoor', '+91 98303 77889', 'rohan.k@example.com', today, tomorrow, 1, 1, 5500, 'High speed Wi-Fi needed', 'Confirmed'],
      ['#BK-1044', 10, '205', 'Executive', 'Ananya Chatterjee', '+91 98304 99001', 'ananya.c@example.com', tomorrow, dayAfter, 2, 1, 5500, 'Vegetarian breakfast', 'Confirmed'],
    ];
    const insertBooking = db.prepare(`
      INSERT INTO room_bookings (booking_code, room_id, room_number, room_type, guest_name, guest_phone, guest_email, check_in, check_out, guests_count, nights, total_amount, special_requests, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const b of bookingsSeed) insertBooking.run(...b);
  }

  const resCount = db.prepare('SELECT COUNT(*) as c FROM table_reservations').get().c;
  if (resCount === 0) {
    const today = new Date().toISOString().slice(0, 10);
    const insertRes = db.prepare(`
      INSERT INTO table_reservations (reservation_code, guest_name, guest_phone, reservation_date, time_slot, guests_count, table_number, occasion, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertRes.run('#TBL-2011', 'Vikram Roy', '+91 98305 12345', today, '08:00 PM', 4, 'Table 4', 'Family Dinner', 'Seated');
    insertRes.run('#TBL-2012', 'Sneha Das', '+91 98306 54321', today, '08:30 PM', 2, 'Table 7', 'Date Night', 'Confirmed');
    insertRes.run('#TBL-2013', 'Debashish Bose', '+91 98307 67890', today, '09:00 PM', 6, 'Table 12', 'Birthday', 'Confirmed');
  }

  const ordersCount = db.prepare('SELECT COUNT(*) as c FROM food_orders').get().c;
  if (ordersCount === 0) {
    const insertOrder = db.prepare(`
      INSERT INTO food_orders (order_code, order_type, source_label, customer_name, customer_phone, delivery_address, pickup_time, table_number, room_number, items_json, items_summary, subtotal, tax, total_amount, status, notes)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    insertOrder.run(
      '#ORD-8492', 'Dine-In', 'Table 4', 'Vikram Roy', '+91 98305 12345', '', '', 'Table 4', '',
      JSON.stringify([{ menu_item_id: 1, name: 'Awadhi Mutton Biryani', price: 480, qty: 1, is_veg: 0 }, { menu_item_id: 10, name: 'Kesar Badam Lassi', price: 140, qty: 1, is_veg: 1 }]),
      '1x Awadhi Mutton Biryani, 1x Kesar Badam Lassi', 620, 0, 620, 'Preparing', 'Less spicy'
    );
    insertOrder.run(
      '#ORD-8491', 'Room Service', 'Room 202', 'Priya Sen', '+91 98302 44556', '', '', '', '202',
      JSON.stringify([{ menu_item_id: 3, name: 'Butter Chicken & Garlic Naan', price: 390, qty: 2, is_veg: 0 }]),
      '2x Butter Chicken & Garlic Naan', 780, 60, 840, 'Preparing', 'Send extra napkins'
    );
    insertOrder.run(
      '#ORD-8490', 'Home Delivery', 'Delivery', 'Saurav Ganguly', '+91 98308 22334', '14 Hindustan Park, Kolkata', '', '', '',
      JSON.stringify([{ menu_item_id: 2, name: 'Paneer Lababdar Thali', price: 340, qty: 1, is_veg: 1 }]),
      '1x Paneer Lababdar Thali, 1x Lassi', 410, 0, 410, 'Ready', 'Ring doorbell once'
    );
    insertOrder.run(
      '#ORD-8489', 'Takeaway', 'Pickup', 'Rituparna Sen', '+91 98309 33445', '', '08:15 PM', '', '',
      JSON.stringify([{ menu_item_id: 4, name: 'Smoky Tandoori Chicken', price: 450, qty: 1, is_veg: 0 }]),
      '1x Smoky Tandoori Chicken', 450, 0, 450, 'Ready', 'Pack green chutney separately'
    );
    insertOrder.run(
      '#ORD-8488', 'Dine-In', 'Table 12', 'Debashish Bose', '+91 98307 67890', '', '', 'Table 12', '',
      JSON.stringify([{ menu_item_id: 9, name: 'Club Sandwich & Artisan Coffee', price: 290, qty: 1, is_veg: 1 }]),
      '1x Club Sandwich & Artisan Coffee', 350, 0, 350, 'Preparing', ''
    );
  }

  const offersCount = db.prepare('SELECT COUNT(*) as c FROM offers').get().c;
  if (offersCount === 0) {
    const insertOffer = db.prepare(`
      INSERT INTO offers (title, badge, code, description, discount_text, valid_until, image_url, is_active)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertOffer.run('Weekend Stay & Dine Escape', 'EXCLUSIVE PACKAGE', 'SAHASTAY15', 'Book a Deluxe or Suite room for 2+ nights and enjoy complimentary gourmet breakfast plus 15% off on dinner.', '15% OFF + Breakfast', '2026-12-31', '/images/room-suite.jpg', 1);
    insertOffer.run('Royal Family Feast', 'DINE-IN SPECIAL', 'FAMILY20', 'Order any 2 Royal Thalis and receive complimentary Saffron Gulab Jamun for the whole table.', 'Free Dessert Platter', '2026-12-31', '/images/exp-dinein.jpg', 1);
    insertOffer.run('Direct Takeaway & Delivery', 'FOOD OFFER', 'HOTFOOD10', 'Flat 10% instant savings on all online Home Delivery and Counter Takeaway orders above ₹600.', '10% Instant Off', '2026-12-31', '/images/exp-delivery.jpg', 1);
  }
}

export default db;
