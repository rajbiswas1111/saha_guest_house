import type {
  AdminOverviewData,
  FoodOrder,
  MenuItem,
  Offer,
  Room,
  RoomBooking,
  SettingsMap,
  TableReservation,
} from './types';

const TOKEN_KEY = 'saha_admin_token';

export function getAdminToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAdminToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getAdminToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token && url.startsWith('/api/admin')) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getSettings: () => request<SettingsMap>('/api/settings'),
  getOffers: () => request<Offer[]>('/api/offers'),
  getRooms: (params?: { checkIn?: string; checkOut?: string; guests?: number; type?: string }) => {
    const qs = new URLSearchParams();
    if (params?.checkIn) qs.set('checkIn', params.checkIn);
    if (params?.checkOut) qs.set('checkOut', params.checkOut);
    if (params?.guests) qs.set('guests', String(params.guests));
    if (params?.type) qs.set('type', params.type);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request<Room[]>(`/api/rooms${suffix}`);
  },
  createBooking: (payload: {
    room_id: number;
    guest_name: string;
    guest_phone: string;
    guest_email?: string;
    check_in: string;
    check_out: string;
    guests_count: number;
    special_requests?: string;
  }) => request<RoomBooking>('/api/bookings', { method: 'POST', body: JSON.stringify(payload) }),

  createReservation: (payload: {
    guest_name: string;
    guest_phone: string;
    reservation_date: string;
    time_slot: string;
    guests_count: number;
    table_number?: string;
    occasion?: string;
  }) => request<TableReservation>('/api/reservations', { method: 'POST', body: JSON.stringify(payload) }),

  getMenu: (all = false) => request<MenuItem[]>(`/api/menu${all ? '?all=true' : ''}`),

  createOrder: (payload: {
    order_type: string;
    customer_name: string;
    customer_phone: string;
    delivery_address?: string;
    pickup_time?: string;
    table_number?: string;
    room_number?: string;
    items: Array<{ menu_item_id: number; name: string; price: number; qty: number; is_veg: number }>;
    notes?: string;
  }) => request<FoodOrder>('/api/orders', { method: 'POST', body: JSON.stringify(payload) }),

  lookupRecords: (q: string) =>
    request<{ bookings: RoomBooking[]; reservations: TableReservation[]; orders: FoodOrder[] }>(
      `/api/my-records?q=${encodeURIComponent(q)}`
    ),

  submitInquiry: (payload: { name: string; phone: string; email?: string; subject: string; message: string }) =>
    request('/api/inquiries', { method: 'POST', body: JSON.stringify(payload) }),

  // Admin
  adminLogin: (username: string, password: string) =>
    request<{ token: string; user: { id: number; username: string; full_name: string; role: string } }>(
      '/api/admin/login',
      { method: 'POST', body: JSON.stringify({ username, password }) }
    ),
  adminMe: () => request<{ user: { id: number; username: string; full_name: string; role: string } }>('/api/admin/me'),
  getAdminOverview: () => request<AdminOverviewData>('/api/admin/overview'),
  updateRoom: (id: number, payload: Partial<Room>) =>
    request<Room>(`/api/admin/rooms/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  updateBookingStatus: (id: number, status: string) =>
    request<RoomBooking>(`/api/admin/bookings/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  updateReservationStatus: (id: number, payload: { status?: string; table_number?: string }) =>
    request<TableReservation>(`/api/admin/reservations/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  updateOrderStatus: (id: number, status: string) =>
    request<FoodOrder>(`/api/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  createMenuItem: (payload: Partial<MenuItem>) =>
    request<MenuItem>('/api/admin/menu', { method: 'POST', body: JSON.stringify(payload) }),
  updateMenuItem: (id: number, payload: Partial<MenuItem>) =>
    request<MenuItem>(`/api/admin/menu/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteMenuItem: (id: number) =>
    request<{ deleted: boolean }>(`/api/admin/menu/${id}`, { method: 'DELETE' }),
  updateSettings: (payload: Partial<SettingsMap>) =>
    request<SettingsMap>('/api/admin/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  updateInquiry: (id: number, status: string) =>
    request(`/api/admin/inquiries/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};
