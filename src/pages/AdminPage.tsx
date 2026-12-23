import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarCheck2,
  UtensilsCrossed,
  Bike,
  BellRing,
  ShoppingBag,
  BookOpen,
  BarChart3,
  Settings,
  Search,
  Bell,
  Plus,
  BedDouble,
  ChefHat,
  IndianRupee,
  TrendingUp,
  LogOut,
  ExternalLink,
  X,
  Menu,
  Check,
  Trash2,
  Edit3,
  Lock,
  Loader2,
} from 'lucide-react';
import { api, getAdminToken, setAdminToken } from '../api';
import { BrandLogo } from '../components/BrandLogo';
import type {
  AdminOverviewData,
  FoodOrder,
  MenuItem,
  OrderType,
  Room,
  SettingsMap,
} from '../types';

type AdminTab =
  | 'overview'
  | 'room-bookings'
  | 'table-orders'
  | 'home-delivery'
  | 'room-service'
  | 'takeaway'
  | 'menu-management'
  | 'reports'
  | 'settings';

const SIDEBAR_ITEMS: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'room-bookings', label: 'Room Bookings', icon: <CalendarCheck2 className="h-4 w-4" /> },
  { id: 'table-orders', label: 'Table Orders', icon: <UtensilsCrossed className="h-4 w-4" /> },
  { id: 'home-delivery', label: 'Home Delivery', icon: <Bike className="h-4 w-4" /> },
  { id: 'room-service', label: 'Room Service', icon: <BellRing className="h-4 w-4" /> },
  { id: 'takeaway', label: 'Takeaway', icon: <ShoppingBag className="h-4 w-4" /> },
  { id: 'menu-management', label: 'Menu Management', icon: <BookOpen className="h-4 w-4" /> },
  { id: 'reports', label: 'Reports', icon: <BarChart3 className="h-4 w-4" /> },
];

export const AdminPage: React.FC = () => {
  const [authUser, setAuthUser] = useState<{ username: string; full_name: string; role: string } | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [loginForm, setLoginForm] = useState({ username: 'admin', password: '' });
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [menuList, setMenuList] = useState<MenuItem[]>([]);
  const [settings, setSettings] = useState<SettingsMap | null>(null);

  // Filters
  const [globalSearch, setGlobalSearch] = useState('');
  const [roomStatusFilter, setRoomStatusFilter] = useState<'All' | 'Available' | 'Occupied' | 'Cleaning'>('All');
  const [orderSourceFilter, setOrderSourceFilter] = useState<'All' | OrderType>('All');

  // Modals
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<FoodOrder | null>(null);
  const [notifOpen, setNotifOpen] = useState(false);
  const [newActionModal, setNewActionModal] = useState<'booking' | 'order' | null>(null);
  const [newMenuModalOpen, setNewMenuModalOpen] = useState(false);

  // Walk-in Booking form
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const [walkInBooking, setWalkInBooking] = useState({
    room_id: '',
    guest_name: '',
    guest_phone: '',
    check_in: today,
    check_out: tomorrow,
    guests_count: 2,
  });

  // Walk-in Food Order form
  const [walkInOrder, setWalkInOrder] = useState({
    order_type: 'Dine-In' as OrderType,
    customer_name: '',
    customer_phone: '',
    table_number: 'Table 2',
    room_number: '101',
    delivery_address: '',
    menu_item_id: '',
    qty: 1,
  });

  // New Menu Item form
  const [newDish, setNewDish] = useState({
    name: '',
    category: 'Chef Specials',
    description: '',
    price: '',
    is_veg: true,
    prep_time: '20 mins',
    image_url: '/images/dish-biryani.jpg',
    is_popular: false,
  });

  const [settingsSaved, setSettingsSaved] = useState(false);

  const loadAdminData = async () => {
    const [overview, menu, s] = await Promise.all([
      api.getAdminOverview(),
      api.getMenu(true),
      api.getSettings(),
    ]);
    setData(overview);
    setMenuList(menu);
    setSettings(s);
    if (!walkInBooking.room_id && overview.rooms.length > 0) {
      const avail = overview.rooms.find((r) => r.status === 'Available') || overview.rooms[0];
      setWalkInBooking((prev) => ({ ...prev, room_id: String(avail.id) }));
    }
    if (!walkInOrder.menu_item_id && menu.length > 0) {
      setWalkInOrder((prev) => ({ ...prev, menu_item_id: String(menu[0].id) }));
    }
  };

  useEffect(() => {
    const init = async () => {
      const token = getAdminToken();
      if (!token) {
        setCheckingAuth(false);
        return;
      }
      try {
        const res = await api.adminMe();
        setAuthUser(res.user);
        await loadAdminData();
      } catch {
        setAdminToken(null);
      } finally {
        setCheckingAuth(false);
      }
    };
    init();
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await api.adminLogin(loginForm.username, loginForm.password);
      setAdminToken(res.token);
      setAuthUser(res.user);
      await loadAdminData();
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    setAdminToken(null);
    setAuthUser(null);
    setData(null);
  };

  const filteredRooms = useMemo(() => {
    if (!data) return [];
    return data.rooms.filter((r) => {
      if (roomStatusFilter !== 'All' && r.status !== roomStatusFilter) return false;
      if (globalSearch.trim()) {
        const q = globalSearch.toLowerCase();
        return (
          r.room_number.toLowerCase().includes(q) ||
          r.room_type.toLowerCase().includes(q) ||
          r.status.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data, roomStatusFilter, globalSearch]);

  const filteredOrders = useMemo(() => {
    if (!data) return [];
    let typeScope: OrderType | 'All' = orderSourceFilter;
    if (activeTab === 'table-orders') typeScope = 'Dine-In';
    else if (activeTab === 'home-delivery') typeScope = 'Home Delivery';
    else if (activeTab === 'room-service') typeScope = 'Room Service';
    else if (activeTab === 'takeaway') typeScope = 'Takeaway';

    return data.orders.filter((o) => {
      if (typeScope !== 'All' && o.order_type !== typeScope) return false;
      if (globalSearch.trim()) {
        const q = globalSearch.toLowerCase();
        return (
          o.order_code.toLowerCase().includes(q) ||
          o.customer_name.toLowerCase().includes(q) ||
          o.items_summary.toLowerCase().includes(q) ||
          o.source_label.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [data, orderSourceFilter, activeTab, globalSearch]);

  const filteredBookings = useMemo(() => {
    if (!data) return [];
    if (!globalSearch.trim()) return data.bookings;
    const q = globalSearch.toLowerCase();
    return data.bookings.filter(
      (b) =>
        b.booking_code.toLowerCase().includes(q) ||
        b.guest_name.toLowerCase().includes(q) ||
        b.room_number.toLowerCase().includes(q) ||
        b.guest_phone.toLowerCase().includes(q)
    );
  }, [data, globalSearch]);

  const handleRoomStatusChange = async (roomId: number, status: Room['status'], status_note?: string) => {
    await api.updateRoom(roomId, { status, status_note });
    await loadAdminData();
    setSelectedRoom(null);
  };

  const handleOrderStatusChange = async (orderId: number, status: FoodOrder['status']) => {
    const updated = await api.updateOrderStatus(orderId, status);
    await loadAdminData();
    setSelectedOrder(updated);
  };

  const handleBookingStatusChange = async (bookingId: number, status: string) => {
    await api.updateBookingStatus(bookingId, status);
    await loadAdminData();
  };

  const handleReservationStatusChange = async (id: number, status: string) => {
    await api.updateReservationStatus(id, { status });
    await loadAdminData();
  };

  const handleCreateWalkInBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createBooking({
      room_id: Number(walkInBooking.room_id),
      guest_name: walkInBooking.guest_name,
      guest_phone: walkInBooking.guest_phone,
      check_in: walkInBooking.check_in,
      check_out: walkInBooking.check_out,
      guests_count: Number(walkInBooking.guests_count),
    });
    setNewActionModal(null);
    setWalkInBooking((p) => ({ ...p, guest_name: '', guest_phone: '' }));
    await loadAdminData();
  };

  const handleCreateWalkInOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const dish = menuList.find((m) => m.id === Number(walkInOrder.menu_item_id));
    if (!dish) return;
    await api.createOrder({
      order_type: walkInOrder.order_type,
      customer_name: walkInOrder.customer_name,
      customer_phone: walkInOrder.customer_phone,
      table_number: walkInOrder.order_type === 'Dine-In' ? walkInOrder.table_number : '',
      room_number: walkInOrder.order_type === 'Room Service' ? walkInOrder.room_number : '',
      delivery_address: walkInOrder.order_type === 'Home Delivery' ? walkInOrder.delivery_address : '',
      items: [{ menu_item_id: dish.id, name: dish.name, price: dish.price, qty: walkInOrder.qty, is_veg: dish.is_veg }],
    });
    setNewActionModal(null);
    setWalkInOrder((p) => ({ ...p, customer_name: '', customer_phone: '' }));
    await loadAdminData();
  };

  const handleCreateDish = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.createMenuItem({
      name: newDish.name,
      category: newDish.category,
      description: newDish.description,
      price: Number(newDish.price),
      is_veg: newDish.is_veg ? 1 : 0,
      prep_time: newDish.prep_time,
      image_url: newDish.image_url,
      is_popular: newDish.is_popular ? 1 : 0,
    });
    setNewMenuModalOpen(false);
    setNewDish({
      name: '',
      category: 'Chef Specials',
      description: '',
      price: '',
      is_veg: true,
      prep_time: '20 mins',
      image_url: '/images/dish-biryani.jpg',
      is_popular: false,
    });
    await loadAdminData();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const updated = await api.updateSettings(settings);
    setSettings(updated);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 3000);
  };

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0F172A] text-white">
        <Loader2 className="h-7 w-7 animate-spin text-[#C8A24B]" />
      </div>
    );
  }

  // ==================== LOGIN SCREEN ====================
  if (!authUser) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0F172A] px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-white p-8 shadow-2xl">
          <div className="mb-6 flex flex-col items-center text-center">
            <BrandLogo />
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-[#131E3A]">
              <Lock className="h-3.5 w-3.5 text-[#DF6A38]" /> Admin Operations Portal
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Username</label>
              <input
                type="text"
                required
                value={loginForm.username}
                onChange={(e) => setLoginForm({ ...loginForm, username: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#131E3A]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Password</label>
              <input
                type="password"
                required
                value={loginForm.password}
                onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#131E3A]"
              />
            </div>

            {loginError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#131E3A] py-3 text-sm font-semibold text-white transition hover:bg-[#1E2F5A]"
            >
              {loggingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Sign In to Dashboard'}
            </button>
          </form>

          <div className="mt-5 rounded-xl border border-[#E8CF8E] bg-[#FCF8EC] p-3 text-center text-xs text-slate-700">
            Demo Credentials: <strong>admin</strong> / <strong>saha@2026</strong>{' '}
            <button
              type="button"
              onClick={() => setLoginForm({ username: 'admin', password: 'saha@2026' })}
              className="ml-1 font-semibold text-[#DF6A38] underline"
            >
              Auto-fill
            </button>
          </div>

          <div className="mt-5 text-center">
            <Link to="/" className="text-xs font-semibold text-slate-500 hover:text-[#131E3A]">
              ← Back to Public Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const kpis = data?.kpis;

  const statusPillClass = (status: string) => {
    switch (status) {
      case 'Occupied':
      case 'Checked-In':
      case 'Out for Delivery':
        return 'bg-blue-500 text-white';
      case 'Available':
      case 'Ready':
      case 'Completed':
      case 'Delivered':
      case 'Seated':
        return 'bg-emerald-500 text-white';
      case 'Cleaning':
      case 'Confirmed':
        return 'bg-amber-400 text-slate-900';
      case 'Preparing':
        return 'bg-[#DF6A38] text-white';
      default:
        return 'bg-slate-200 text-slate-700';
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] text-[#111827]">
      {/* ==================== DARK NAVY SIDEBAR (Reference Image 2) ==================== */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#0F172A] text-slate-300 transition-transform lg:static lg:translate-x-0 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <BrandLogo variant="dark" compact />
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {SIDEBAR_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileSidebarOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-slate-800/90 text-white shadow-xs'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-3 space-y-1">
          <button
            onClick={() => {
              setActiveTab('settings');
              setMobileSidebarOpen(false);
            }}
            className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              activeTab === 'settings'
                ? 'bg-slate-800 text-white'
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-white'
            }`}
          >
            <Settings className="h-4 w-4" />
            <span>Settings</span>
          </button>

          <Link
            to="/"
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-medium text-[#E8CF8E] hover:bg-slate-800/50"
          >
            <ExternalLink className="h-4 w-4" />
            <span>View Public Website</span>
          </Link>

          <div className="mt-2 flex items-center justify-between rounded-xl bg-slate-900/80 px-3 py-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#C8A24B] text-xs font-bold text-[#0F172A]">
                AM
              </div>
              <div>
                <div className="text-xs font-semibold text-white">{authUser.full_name}</div>
                <div className="text-[10px] text-slate-400">{authUser.role}</div>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ==================== MAIN CONTENT AREA ==================== */}
      <div className="flex flex-1 flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#131E3A]">
                {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label || 'Settings'}
              </h1>
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <span>Today: {todayFormatted}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                  • <span className="h-2 w-2 rounded-full bg-emerald-500" /> Online
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative hidden sm:block w-64">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search bookings, orders..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-[#131E3A] focus:bg-white"
              />
            </div>

            <div className="relative">
              <button
                onClick={() => setNotifOpen((v) => !v)}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#131E3A] px-1 text-[10px] font-bold text-white">
                  {(kpis?.liveKitchenOrders || 0) + (data?.inquiries.filter((i) => i.status === 'New').length || 0)}
                </span>
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl z-50">
                  <div className="mb-2 text-xs font-bold text-[#131E3A]">Live Alerts</div>
                  <div className="space-y-2 max-h-56 overflow-y-auto text-xs">
                    {data?.orders.slice(0, 3).map((o) => (
                      <div key={o.id} className="rounded-lg bg-slate-50 p-2">
                        <div className="font-semibold text-[#131E3A]">
                          {o.order_code} • {o.source_label}
                        </div>
                        <div className="text-slate-500">{o.items_summary}</div>
                      </div>
                    ))}
                    {data?.inquiries.slice(0, 2).map((inq) => (
                      <div key={inq.id} className="rounded-lg bg-orange-50 p-2">
                        <div className="font-semibold text-[#DF6A38]">Inquiry: {inq.name}</div>
                        <div className="text-slate-600 truncate">{inq.message}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setNewActionModal('booking')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0F172A] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#1E293B]"
            >
              <Plus className="h-3.5 w-3.5" /> New Booking/Order
            </button>
          </div>
        </header>

        {/* Main Scrollable Workspace */}
        <main className="flex-1 p-4 sm:p-6 space-y-6">
          {/* ==================== OVERVIEW TAB (Reference Image 2) ==================== */}
          {activeTab === 'overview' && data && kpis && (
            <>
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Today’s Revenue →</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-[#131E3A]">
                      <IndianRupee className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-2 text-2xl sm:text-3xl font-bold text-[#131E3A]">
                    ₹{kpis.todayRevenue.toLocaleString('en-IN')}
                  </div>
                  <div className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-emerald-600">
                    <TrendingUp className="h-3.5 w-3.5" /> +14.2% <span className="font-normal text-slate-500">from yesterday</span>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Active Room Bookings</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-[#131E3A]">
                      <BedDouble className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-2 text-2xl sm:text-3xl font-bold text-[#131E3A]">
                    {kpis.occupiedRooms}/{kpis.totalRooms}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">{kpis.occupancyRate}% Occupancy Rate</div>
                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#131E3A]"
                      style={{ width: `${kpis.occupancyRate}%` }}
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Live Kitchen Orders</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-[#131E3A]">
                      <ChefHat className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-2 text-2xl sm:text-3xl font-bold text-[#131E3A]">
                    {kpis.liveKitchenOrders}
                  </div>
                  <div className="mt-1.5 text-xs text-slate-500">
                    {kpis.preparingCount} preparing, {kpis.readyCount} ready
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Pending Deliveries</span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-[#131E3A]">
                      <Bike className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-2 text-2xl sm:text-3xl font-bold text-[#131E3A]">
                    {kpis.pendingDeliveries}
                  </div>
                  <div className="mt-1.5 text-xs text-slate-500">
                    {kpis.outForDeliveryCount} out for delivery, {kpis.dispatchingCount} dispatching
                  </div>
                </div>
              </div>

              {/* Live Room Availability Status Grid (Reference Image 2) */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-serif text-lg font-semibold text-[#131E3A]">
                    Live Room Availability Status
                  </h2>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {[
                      { key: 'All', label: `All Rooms (${kpis.totalRooms})` },
                      { key: 'Available', label: `Available (${kpis.availableRooms})` },
                      { key: 'Occupied', label: `Occupied (${kpis.occupiedRooms})` },
                      { key: 'Cleaning', label: `Cleaning (${kpis.cleaningRooms})` },
                    ].map((tab) => (
                      <button
                        key={tab.key}
                        onClick={() => setRoomStatusFilter(tab.key as typeof roomStatusFilter)}
                        className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                          roomStatusFilter === tab.key
                            ? 'bg-slate-100 text-[#131E3A]'
                            : 'text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {filteredRooms.map((room) => (
                    <button
                      key={room.id}
                      onClick={() => setSelectedRoom(room)}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 p-3 text-left transition hover:border-[#131E3A] hover:shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div>
                          <div className="text-sm font-bold text-[#131E3A]">{room.room_number}</div>
                          <div className="text-[11px] text-slate-500">{room.room_type}</div>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusPillClass(
                            room.status
                          )}`}
                        >
                          {room.status}
                        </span>
                      </div>
                      <div className="mt-2 truncate text-[10px] text-slate-400">
                        {room.status_note}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Live Food Order Queue (Reference Image 2) */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-serif text-lg font-semibold text-[#131E3A]">
                    Live Food Order Queue
                  </h2>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {(['All', 'Dine-In', 'Room Service', 'Home Delivery', 'Takeaway'] as const).map((src) => (
                      <button
                        key={src}
                        onClick={() => setOrderSourceFilter(src)}
                        className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                          orderSourceFilter === src
                            ? 'bg-slate-100 text-[#131E3A]'
                            : 'text-slate-500 hover:bg-slate-50'
                        }`}
                      >
                        {src === 'All' ? 'All Orders' : src === 'Dine-In' ? 'Table Orders' : src}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2.5 pr-3 font-semibold">Order ID</th>
                        <th className="py-2.5 pr-3 font-semibold">Customer / Item</th>
                        <th className="py-2.5 pr-3 font-semibold">Source</th>
                        <th className="py-2.5 pr-3 font-semibold">Time</th>
                        <th className="py-2.5 pr-3 font-semibold">Status</th>
                        <th className="py-2.5 pr-3 font-semibold">Amount</th>
                        <th className="py-2.5 text-right font-semibold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-slate-50/70">
                          <td className="py-3 pr-3 font-mono font-bold text-[#131E3A]">{o.order_code}</td>
                          <td className="py-3 pr-3">
                            <div className="font-semibold text-slate-800">{o.items_summary}</div>
                            <div className="text-[11px] text-slate-500">{o.customer_name}</div>
                          </td>
                          <td className="py-3 pr-3">
                            <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-[#131E3A]">
                              {o.source_label}
                            </span>{' '}
                            <span className="text-slate-500">{o.order_type}</span>
                          </td>
                          <td className="py-3 pr-3 text-slate-500">
                            {o.created_at?.slice(11, 16) || 'Just now'}
                          </td>
                          <td className="py-3 pr-3">
                            <span
                              className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClass(
                                o.status
                              )}`}
                            >
                              {o.status}
                            </span>
                          </td>
                          <td className="py-3 pr-3 font-bold text-[#131E3A]">
                            ₹{o.total_amount.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => setSelectedOrder(o)}
                              className="rounded-lg border border-slate-200 px-3 py-1 font-semibold text-[#131E3A] hover:bg-slate-100"
                            >
                              View
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* ==================== ROOM BOOKINGS TAB ==================== */}
          {activeTab === 'room-bookings' && data && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-semibold text-[#131E3A]">
                  All Room Bookings ({filteredBookings.length})
                </h2>
                <button
                  onClick={() => setNewActionModal('booking')}
                  className="rounded-lg bg-[#131E3A] px-3.5 py-2 text-xs font-semibold text-white"
                >
                  + Walk-In Booking
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-2.5 pr-3">Code</th>
                      <th className="py-2.5 pr-3">Guest</th>
                      <th className="py-2.5 pr-3">Room</th>
                      <th className="py-2.5 pr-3">Dates</th>
                      <th className="py-2.5 pr-3">Amount</th>
                      <th className="py-2.5 pr-3">Status</th>
                      <th className="py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredBookings.map((b) => (
                      <tr key={b.id}>
                        <td className="py-3 pr-3 font-mono font-bold text-[#131E3A]">{b.booking_code}</td>
                        <td className="py-3 pr-3">
                          <div className="font-semibold">{b.guest_name}</div>
                          <div className="text-[11px] text-slate-500">{b.guest_phone}</div>
                        </td>
                        <td className="py-3 pr-3 font-semibold">
                          Room {b.room_number} ({b.room_type})
                        </td>
                        <td className="py-3 pr-3 text-slate-600">
                          {b.check_in} → {b.check_out} ({b.nights}n)
                        </td>
                        <td className="py-3 pr-3 font-bold">₹{b.total_amount.toLocaleString('en-IN')}</td>
                        <td className="py-3 pr-3">
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClass(b.status)}`}>
                            {b.status}
                          </span>
                        </td>
                        <td className="py-3 text-right space-x-1.5">
                          {b.status === 'Confirmed' && (
                            <button
                              onClick={() => handleBookingStatusChange(b.id, 'Checked-In')}
                              className="rounded-lg bg-blue-600 px-2.5 py-1 font-semibold text-white hover:bg-blue-700"
                            >
                              Check In
                            </button>
                          )}
                          {b.status === 'Checked-In' && (
                            <button
                              onClick={() => handleBookingStatusChange(b.id, 'Checked-Out')}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white hover:bg-emerald-700"
                            >
                              Check Out
                            </button>
                          )}
                          {['Confirmed', 'Checked-In'].includes(b.status) && (
                            <button
                              onClick={() => handleBookingStatusChange(b.id, 'Cancelled')}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ==================== ORDER CHANNEL TABS (Table / Delivery / Room Service / Takeaway) ==================== */}
          {(['table-orders', 'home-delivery', 'room-service', 'takeaway'] as AdminTab[]).includes(activeTab) && data && (
            <div className="space-y-6">
              {activeTab === 'table-orders' && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                  <h2 className="mb-3 font-serif text-lg font-semibold text-[#131E3A]">
                    Upcoming Table Reservations ({data.reservations.length})
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {data.reservations.map((r) => (
                      <div key={r.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs font-bold text-[#131E3A]">{r.reservation_code}</span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusPillClass(r.status)}`}>
                            {r.status}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-[#131E3A]">
                          {r.guest_name} • {r.table_number}
                        </div>
                        <div className="text-xs text-slate-500">
                          {r.reservation_date} at {r.time_slot} • {r.guests_count} Guests
                        </div>
                        <div className="flex gap-2 pt-1">
                          {r.status === 'Confirmed' && (
                            <button
                              onClick={() => handleReservationStatusChange(r.id, 'Seated')}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white"
                            >
                              Seat Guests
                            </button>
                          )}
                          {r.status !== 'Completed' && (
                            <button
                              onClick={() => handleReservationStatusChange(r.id, 'Completed')}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                            >
                              Complete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="font-serif text-lg font-semibold text-[#131E3A]">
                    {SIDEBAR_ITEMS.find((i) => i.id === activeTab)?.label} Queue ({filteredOrders.length})
                  </h2>
                  <button
                    onClick={() => setNewActionModal('order')}
                    className="rounded-lg bg-[#DF6A38] px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    + New Food Order
                  </button>
                </div>

                <div className="space-y-3">
                  {filteredOrders.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#131E3A]">{o.order_code}</span>
                          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-[#131E3A]">
                            {o.source_label}
                          </span>
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusPillClass(o.status)}`}>
                            {o.status}
                          </span>
                        </div>
                        <div className="mt-1 text-sm font-semibold text-slate-800">{o.items_summary}</div>
                        <div className="text-xs text-slate-500">
                          {o.customer_name} • {o.customer_phone}
                          {o.delivery_address ? ` • ${o.delivery_address}` : ''}
                          {o.pickup_time ? ` • Pickup: ${o.pickup_time}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="mr-2 text-base font-bold text-[#131E3A]">
                          ₹{o.total_amount.toLocaleString('en-IN')}
                        </span>
                        <button
                          onClick={() => setSelectedOrder(o)}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#131E3A] hover:bg-slate-50"
                        >
                          Manage
                        </button>
                      </div>
                    </div>
                  ))}
                  {filteredOrders.length === 0 && (
                    <div className="py-10 text-center text-sm text-slate-500">
                      No active orders in this channel right now.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== MENU MANAGEMENT TAB ==================== */}
          {activeTab === 'menu-management' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-serif text-lg font-semibold text-[#131E3A]">
                    Restaurant Menu Catalog ({menuList.length} Dishes)
                  </h2>
                  <p className="text-xs text-slate-500">Add new dishes, update pricing, or pause availability</p>
                </div>
                <button
                  onClick={() => setNewMenuModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#DF6A38] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C8592A]"
                >
                  <Plus className="h-4 w-4" /> Add Dish
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {menuList.map((item) => (
                  <div
                    key={item.id}
                    className={`flex gap-3 rounded-xl border p-3 ${
                      item.is_available ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50 opacity-70'
                    }`}
                  >
                    <img src={item.image_url} alt={item.name} className="h-20 w-20 rounded-lg object-cover shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="truncate text-sm font-bold text-[#131E3A]">{item.name}</div>
                        <span className="text-sm font-bold text-[#DF6A38]">₹{item.price}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {item.category} • {item.is_veg ? 'Veg' : 'Non-Veg'} • {item.prep_time}
                      </div>
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          onClick={async () => {
                            await api.updateMenuItem(item.id, { is_available: item.is_available ? 0 : 1 });
                            await loadAdminData();
                          }}
                          className={`rounded-md px-2 py-1 text-[11px] font-semibold ${
                            item.is_available
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {item.is_available ? 'In Stock' : 'Paused'}
                        </button>
                        <button
                          onClick={async () => {
                            const nextPrice = prompt(`Update price for ${item.name} (₹):`, String(item.price));
                            if (nextPrice && !Number.isNaN(Number(nextPrice))) {
                              await api.updateMenuItem(item.id, { price: Number(nextPrice) });
                              await loadAdminData();
                            }
                          }}
                          className="rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          <Edit3 className="inline h-3 w-3 mr-0.5" /> Price
                        </button>
                        <button
                          onClick={async () => {
                            await api.deleteMenuItem(item.id);
                            await loadAdminData();
                          }}
                          className="ml-auto rounded-md p-1 text-rose-500 hover:bg-rose-50"
                          title="Delete Dish"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ==================== REPORTS TAB ==================== */}
          {activeTab === 'reports' && data && kpis && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-semibold text-slate-500">Room Booking Revenue</div>
                  <div className="mt-2 text-2xl font-bold text-[#131E3A]">
                    ₹{kpis.roomRevenue.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-semibold text-slate-500">Restaurant &amp; Delivery Revenue</div>
                  <div className="mt-2 text-2xl font-bold text-[#DF6A38]">
                    ₹{kpis.foodRevenue.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5">
                  <div className="text-xs font-semibold text-slate-500">Total Orders &amp; Bookings</div>
                  <div className="mt-2 text-2xl font-bold text-emerald-600">
                    {data.bookings.length + data.orders.length}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="mb-4 font-serif text-lg font-semibold text-[#131E3A]">
                  Revenue Breakdown by Channel
                </h3>
                <div className="space-y-3">
                  {(['Dine-In', 'Room Service', 'Home Delivery', 'Takeaway'] as OrderType[]).map((type) => {
                    const sum = data.orders
                      .filter((o) => o.order_type === type && o.status !== 'Cancelled')
                      .reduce((s, o) => s + o.total_amount, 0);
                    const pct = kpis.foodRevenue ? Math.round((sum / kpis.foodRevenue) * 100) : 0;
                    return (
                      <div key={type}>
                        <div className="mb-1 flex justify-between text-xs font-semibold">
                          <span>{type}</span>
                          <span>
                            ₹{sum.toLocaleString('en-IN')} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-[#DF6A38]" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5">
                <h3 className="mb-3 font-serif text-lg font-semibold text-[#131E3A]">
                  Guest Inquiries ({data.inquiries.length})
                </h3>
                {data.inquiries.length === 0 ? (
                  <p className="text-xs text-slate-500">No guest contact messages yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.inquiries.map((inq) => (
                      <div key={inq.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs">
                        <div>
                          <div className="font-bold text-[#131E3A]">
                            {inq.name} ({inq.phone}) — {inq.subject}
                          </div>
                          <div className="text-slate-600">{inq.message}</div>
                        </div>
                        <button
                          onClick={async () => {
                            await api.updateInquiry(inq.id, 'Resolved');
                            await loadAdminData();
                          }}
                          className="rounded-lg bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700"
                        >
                          {inq.status}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== SETTINGS TAB ==================== */}
          {activeTab === 'settings' && settings && (
            <form
              onSubmit={handleSaveSettings}
              className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
            >
              <h2 className="font-serif text-lg font-semibold text-[#131E3A]">
                Guest House &amp; Restaurant Settings
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Guest House Name</label>
                  <input
                    type="text"
                    value={settings.brandName || ''}
                    onChange={(e) => setSettings({ ...settings, brandName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Reception Phone</label>
                  <input
                    type="text"
                    value={settings.phone || ''}
                    onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">WhatsApp Number</label>
                  <input
                    type="text"
                    value={settings.whatsapp || ''}
                    onChange={(e) => setSettings({ ...settings, whatsapp: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Contact Email</label>
                  <input
                    type="email"
                    value={settings.email || ''}
                    onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-600">Property Address</label>
                  <input
                    type="text"
                    value={settings.address || ''}
                    onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Check-In Time</label>
                  <input
                    type="text"
                    value={settings.checkInTime || ''}
                    onChange={(e) => setSettings({ ...settings, checkInTime: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-600">Check-Out Time</label>
                  <input
                    type="text"
                    value={settings.checkOutTime || ''}
                    onChange={(e) => setSettings({ ...settings, checkOutTime: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
              </div>

              {settingsSaved && (
                <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
                  <Check className="h-4 w-4" /> Settings saved and synced with live site.
                </div>
              )}

              <button
                type="submit"
                className="rounded-xl bg-[#131E3A] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#1E2F5A]"
              >
                Save Settings
              </button>
            </form>
          )}
        </main>
      </div>

      {/* ==================== MODAL: ROOM STATUS UPDATE ==================== */}
      {selectedRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-semibold text-[#131E3A]">
                Room {selectedRoom.room_number} — {selectedRoom.room_type}
              </h3>
              <button onClick={() => setSelectedRoom(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Current Rate: ₹{selectedRoom.price_per_night}/night • Status: <strong>{selectedRoom.status}</strong>
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(['Available', 'Occupied', 'Cleaning'] as Room['status'][]).map((st) => (
                <button
                  key={st}
                  onClick={() => handleRoomStatusChange(selectedRoom.id, st)}
                  className={`rounded-xl py-2.5 text-xs font-semibold transition ${
                    selectedRoom.status === st
                      ? statusPillClass(st)
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: ORDER DETAIL & STATUS ==================== */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="font-mono text-xs font-bold text-[#DF6A38]">{selectedOrder.order_code}</span>
                <h3 className="font-serif text-lg font-semibold text-[#131E3A]">
                  {selectedOrder.order_type} ({selectedOrder.source_label})
                </h3>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-1.5 text-xs text-slate-600">
              <div>
                <strong>Customer:</strong> {selectedOrder.customer_name} ({selectedOrder.customer_phone})
              </div>
              <div>
                <strong>Dishes:</strong> {selectedOrder.items_summary}
              </div>
              {selectedOrder.delivery_address && (
                <div>
                  <strong>Address:</strong> {selectedOrder.delivery_address}
                </div>
              )}
              {selectedOrder.notes && (
                <div>
                  <strong>Notes:</strong> {selectedOrder.notes}
                </div>
              )}
              <div className="pt-1 text-sm font-bold text-[#131E3A]">
                Total: ₹{selectedOrder.total_amount.toLocaleString('en-IN')}
              </div>
            </div>

            <div>
              <div className="mb-2 text-xs font-semibold text-slate-500">Update Order Status</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  ['Preparing', 'Ready', 'Out for Delivery', 'Delivered', 'Completed', 'Cancelled'] as FoodOrder['status'][]
                ).map((st) => (
                  <button
                    key={st}
                    onClick={() => handleOrderStatusChange(selectedOrder.id, st)}
                    className={`rounded-xl py-2 text-xs font-semibold transition ${
                      selectedOrder.status === st
                        ? statusPillClass(st)
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: NEW WALK-IN BOOKING OR ORDER ==================== */}
      {newActionModal && data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex gap-2">
                <button
                  onClick={() => setNewActionModal('booking')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    newActionModal === 'booking' ? 'bg-[#131E3A] text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  New Room Booking
                </button>
                <button
                  onClick={() => setNewActionModal('order')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    newActionModal === 'order' ? 'bg-[#DF6A38] text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  New Food Order
                </button>
              </div>
              <button onClick={() => setNewActionModal(null)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>

            {newActionModal === 'booking' ? (
              <form onSubmit={handleCreateWalkInBooking} className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-semibold">Select Room</label>
                  <select
                    value={walkInBooking.room_id}
                    onChange={(e) => setWalkInBooking({ ...walkInBooking, room_id: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {data.rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        Room {r.room_number} — {r.room_type} (₹{r.price_per_night}) [{r.status}]
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Guest Name"
                    value={walkInBooking.guest_name}
                    onChange={(e) => setWalkInBooking({ ...walkInBooking, guest_name: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone"
                    value={walkInBooking.guest_phone}
                    onChange={(e) => setWalkInBooking({ ...walkInBooking, guest_phone: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={walkInBooking.check_in}
                    onChange={(e) => setWalkInBooking({ ...walkInBooking, check_in: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    type="date"
                    value={walkInBooking.check_out}
                    onChange={(e) => setWalkInBooking({ ...walkInBooking, check_out: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#131E3A] py-2.5 text-sm font-semibold text-white"
                >
                  Create Room Booking
                </button>
              </form>
            ) : (
              <form onSubmit={handleCreateWalkInOrder} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={walkInOrder.order_type}
                    onChange={(e) => setWalkInOrder({ ...walkInOrder, order_type: e.target.value as OrderType })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    <option value="Dine-In">Dine-In (Table)</option>
                    <option value="Room Service">Room Service</option>
                    <option value="Home Delivery">Home Delivery</option>
                    <option value="Takeaway">Takeaway</option>
                  </select>
                  {walkInOrder.order_type === 'Dine-In' && (
                    <input
                      type="text"
                      placeholder="Table 4"
                      value={walkInOrder.table_number}
                      onChange={(e) => setWalkInOrder({ ...walkInOrder, table_number: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  )}
                  {walkInOrder.order_type === 'Room Service' && (
                    <input
                      type="text"
                      placeholder="Room 202"
                      value={walkInOrder.room_number}
                      onChange={(e) => setWalkInOrder({ ...walkInOrder, room_number: e.target.value })}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                    />
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Customer Name"
                    value={walkInOrder.customer_name}
                    onChange={(e) => setWalkInOrder({ ...walkInOrder, customer_name: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone"
                    value={walkInOrder.customer_phone}
                    onChange={(e) => setWalkInOrder({ ...walkInOrder, customer_phone: e.target.value })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={walkInOrder.menu_item_id}
                    onChange={(e) => setWalkInOrder({ ...walkInOrder, menu_item_id: e.target.value })}
                    className="col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {menuList.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} (₹{m.price})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={walkInOrder.qty}
                    onChange={(e) => setWalkInOrder({ ...walkInOrder, qty: Number(e.target.value) })}
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl bg-[#DF6A38] py-2.5 text-sm font-semibold text-white"
                >
                  Send to Kitchen Queue
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ==================== MODAL: ADD MENU ITEM ==================== */}
      {newMenuModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={handleCreateDish} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold text-[#131E3A]">Add New Menu Dish</h3>
              <button type="button" onClick={() => setNewMenuModalOpen(false)} className="text-slate-400">
                <X className="h-5 w-5" />
              </button>
            </div>
            <input
              type="text"
              required
              placeholder="Dish Name *"
              value={newDish.name}
              onChange={(e) => setNewDish({ ...newDish, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newDish.category}
                onChange={(e) => setNewDish({ ...newDish, category: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {['Chef Specials', 'Biryani', 'Thali', 'Tandoor & Starters', 'Desserts', 'Beverages'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                placeholder="Price (₹) *"
                value={newDish.price}
                onChange={(e) => setNewDish({ ...newDish, price: e.target.value })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Dish description"
              value={newDish.description}
              onChange={(e) => setNewDish({ ...newDish, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={newDish.is_veg}
                  onChange={(e) => setNewDish({ ...newDish, is_veg: e.target.checked })}
                />
                Vegetarian Dish
              </label>
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={newDish.is_popular}
                  onChange={(e) => setNewDish({ ...newDish, is_popular: e.target.checked })}
                />
                Mark Bestseller
              </label>
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#DF6A38] py-2.5 text-sm font-semibold text-white"
            >
              Add Dish to Menu
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
