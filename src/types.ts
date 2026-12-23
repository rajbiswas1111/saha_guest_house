export interface SettingsMap {
  brandName: string;
  brandSubtitle: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  checkInTime: string;
  checkOutTime: string;
  gstPercent: string;
  deliveryFee: string;
}

export interface Room {
  id: number;
  room_number: string;
  room_type: string;
  floor: number;
  price_per_night: number;
  max_guests: number;
  bed_type: string;
  size_sqft: number;
  amenities: string;
  description: string;
  image_url: string;
  status: 'Available' | 'Occupied' | 'Cleaning' | 'Maintenance';
  status_note: string;
  isAvailableForDates?: boolean;
}

export interface RoomBooking {
  id: number;
  booking_code: string;
  room_id: number;
  room_number: string;
  room_type: string;
  guest_name: string;
  guest_phone: string;
  guest_email: string;
  check_in: string;
  check_out: string;
  guests_count: number;
  nights: number;
  total_amount: number;
  special_requests: string;
  status: 'Confirmed' | 'Checked-In' | 'Checked-Out' | 'Cancelled';
  created_at: string;
}

export interface TableReservation {
  id: number;
  reservation_code: string;
  guest_name: string;
  guest_phone: string;
  reservation_date: string;
  time_slot: string;
  guests_count: number;
  table_number: string;
  occasion: string;
  status: 'Confirmed' | 'Seated' | 'Completed' | 'Cancelled';
  created_at: string;
}

export interface MenuItem {
  id: number;
  name: string;
  category: string;
  description: string;
  price: number;
  is_veg: number;
  rating: number;
  prep_time: string;
  image_url: string;
  is_popular: number;
  is_available: number;
}

export type OrderType = 'Dine-In' | 'Room Service' | 'Home Delivery' | 'Takeaway';

export interface CartItem {
  menu_item_id: number;
  name: string;
  price: number;
  qty: number;
  is_veg: number;
  image_url: string;
}

export interface FoodOrder {
  id: number;
  order_code: string;
  order_type: OrderType;
  source_label: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  pickup_time: string;
  table_number: string;
  room_number: string;
  items_json: string;
  items_summary: string;
  subtotal: number;
  tax: number;
  total_amount: number;
  status: 'Preparing' | 'Ready' | 'Out for Delivery' | 'Delivered' | 'Completed' | 'Cancelled';
  notes: string;
  created_at: string;
}

export interface Offer {
  id: number;
  title: string;
  badge: string;
  code: string;
  description: string;
  discount_text: string;
  valid_until: string;
  image_url: string;
  is_active: number;
}

export interface Inquiry {
  id: number;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export interface AdminKPIs {
  todayRevenue: number;
  foodRevenue: number;
  roomRevenue: number;
  totalRooms: number;
  occupiedRooms: number;
  availableRooms: number;
  cleaningRooms: number;
  occupancyRate: number;
  liveKitchenOrders: number;
  preparingCount: number;
  readyCount: number;
  pendingDeliveries: number;
  outForDeliveryCount: number;
  dispatchingCount: number;
}

export interface AdminOverviewData {
  kpis: AdminKPIs;
  rooms: Room[];
  orders: FoodOrder[];
  bookings: RoomBooking[];
  reservations: TableReservation[];
  inquiries: Inquiry[];
}
