import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BedDouble,
  UtensilsCrossed,
  Bike,
  ShoppingBag,
  ShoppingCart,
  Search,
  Menu,
  X,
  Star,
  Plus,
  Minus,
  Phone,
  MessageCircle,
  BookOpen,
  ChevronRight,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  Users,
  Wifi,
  Coffee,
  Copy,
  Check,
  Mail,
} from 'lucide-react';
import { api } from '../api';
import { BrandLogo } from '../components/BrandLogo';
import { CartDrawer } from '../components/CartDrawer';
import { RoomBookingModal, TableReserveModal } from '../components/BookingModal';
import { MyBookingsModal } from '../components/MyBookingsModal';
import type { CartItem, MenuItem, Offer, OrderType, Room, SettingsMap } from '../types';

const MENU_CATEGORIES = ['All Dishes', 'Chef Specials', 'Biryani', 'Thali', 'Tandoor & Starters', 'Desserts', 'Beverages'];
const ROOM_TYPES = ['All', 'Standard', 'Deluxe', 'Executive', 'Suite', 'Family Suite'];

export const HomePage: React.FC = () => {
  const today = new Date().toISOString().slice(0, 10);
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

  const [settings, setSettings] = useState<SettingsMap | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [offers, setOffers] = useState<Offer[]>([]);

  // Hero quick-action & filter states
  const [heroTab, setHeroTab] = useState<'room' | 'table' | 'delivery' | 'takeaway'>('table');
  const [checkIn, setCheckIn] = useState(today);
  const [checkOut, setCheckOut] = useState(tomorrow);
  const [guestCount, setGuestCount] = useState(2);
  const [roomTypeFilter, setRoomTypeFilter] = useState('All');

  const [tableDate, setTableDate] = useState(today);
  const [tableTime, setTableTime] = useState('08:00 PM');
  const [tableGuests, setTableGuests] = useState(4);
  const [deliveryLocation, setDeliveryLocation] = useState('');
  const [pickupSlot, setPickupSlot] = useState('In 25 mins');

  // Menu states
  const [selectedCategory, setSelectedCategory] = useState('All Dishes');
  const [vegOnly, setVegOnly] = useState(false);
  const [menuSearch, setMenuSearch] = useState('');
  const [orderType, setOrderType] = useState<OrderType>('Dine-In');

  // Cart & Modals
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [myBookingsOpen, setMyBookingsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

  // Contact form
  const [contactForm, setContactForm] = useState({ name: '', phone: '', email: '', subject: 'Room & Event Inquiry', message: '' });
  const [contactSent, setContactSent] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const loadData = async () => {
    try {
      const [s, r, m, o] = await Promise.all([
        api.getSettings(),
        api.getRooms({ checkIn, checkOut }),
        api.getMenu(),
        api.getOffers(),
      ]);
      setSettings(s);
      setRooms(r);
      setMenuItems(m);
      setOffers(o);
    } catch (err) {
      console.error('Failed to load initial data', err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const refreshAvailability = async () => {
    const r = await api.getRooms({ checkIn, checkOut, guests: guestCount });
    setRooms(r);
    document.getElementById('stay')?.scrollIntoView({ behavior: 'smooth' });
  };

  // Show one representative room per type + availability count, or all matching rooms
  const filteredRooms = useMemo(() => {
    return rooms.filter((r) => {
      if (roomTypeFilter !== 'All' && r.room_type !== roomTypeFilter) return false;
      return r.max_guests >= 1;
    });
  }, [rooms, roomTypeFilter]);

  // Display top 6 rooms cleanly on home with toggle for all 24
  const [showAllRooms, setShowAllRooms] = useState(false);
  const displayedRooms = useMemo(() => {
    if (showAllRooms) return filteredRooms;
    // Show first 6 prioritizing available ones and diverse types
    const sorted = [...filteredRooms].sort((a, b) => Number(b.isAvailableForDates) - Number(a.isAvailableForDates));
    return sorted.slice(0, 6);
  }, [filteredRooms, showAllRooms]);

  const filteredMenu = useMemo(() => {
    return menuItems.filter((item) => {
      if (selectedCategory !== 'All Dishes' && item.category !== selectedCategory) return false;
      if (vegOnly && !item.is_veg) return false;
      if (menuSearch.trim()) {
        const q = menuSearch.toLowerCase();
        return item.name.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
      }
      return true;
    });
  }, [menuItems, selectedCategory, vegOnly, menuSearch]);

  const popularDishes = useMemo(() => {
    if (selectedCategory === 'All Dishes') return menuItems.slice(0, 4);
    return filteredMenu.slice(0, 4);
  }, [menuItems, filteredMenu, selectedCategory]);

  const addToCart = (item: MenuItem, preferredMode?: OrderType) => {
    if (preferredMode) setOrderType(preferredMode);
    setCart((prev) => {
      const existing = prev.find((c) => c.menu_item_id === item.id);
      if (existing) {
        return prev.map((c) => (c.menu_item_id === item.id ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          menu_item_id: item.id,
          name: item.name,
          price: item.price,
          qty: 1,
          is_veg: item.is_veg,
          image_url: item.image_url,
        },
      ];
    });
  };

  const updateCartQty = (menuItemId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.menu_item_id === menuItemId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);

  const openMenuWithMode = (mode: OrderType) => {
    setOrderType(mode);
    document.getElementById('order-food')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.submitInquiry(contactForm);
    setContactSent(true);
    setContactForm({ name: '', phone: '', email: '', subject: 'Room & Event Inquiry', message: '' });
    setTimeout(() => setContactSent(false), 4000);
  };

  const phoneDisplay = settings?.phone || '+91 98300 45678';
  const whatsappNumber = settings?.whatsapp || '919830045678';

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#FFFFFF] pb-20 md:pb-0">
      {/* ==================== TOP NAVIGATION ==================== */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 md:h-[72px] max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <a href="#" className="min-w-0">
            <BrandLogo />
          </a>

          {/* Desktop Center Nav */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#stay" className="transition hover:text-[#131E3A]">Stay</a>
            <a href="#dine-in" className="transition hover:text-[#131E3A]">Dine-In</a>
            <a href="#order-food" className="transition hover:text-[#131E3A]">Order Food</a>
            <a href="#offers" className="transition hover:text-[#131E3A]">Offers</a>
            <a href="#gallery" className="transition hover:text-[#131E3A]">Gallery</a>
            <a href="#contact" className="transition hover:text-[#131E3A]">Contact</a>
            <Link
              to="/admin"
              className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-[#131E3A] transition hover:bg-[#131E3A] hover:text-white"
            >
              Admin
            </Link>
          </nav>

          {/* Desktop Right Actions */}
          <div className="hidden md:flex items-center gap-3">
            <button
              onClick={() => setCartOpen(true)}
              className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-50"
              aria-label="Open Cart"
            >
              <ShoppingCart className="h-4.5 w-4.5" />
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#131E3A] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            </button>
            <button
              onClick={() => setMyBookingsOpen(true)}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#131E3A] transition hover:bg-slate-50"
            >
              My Bookings
            </button>
            <a
              href="#stay"
              className="rounded-lg bg-[#131E3A] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E2F5A]"
            >
              Book Now
            </a>
          </div>

          {/* Mobile Right Icons (Matches Reference Image 3) */}
          <div className="flex md:hidden shrink-0 items-center gap-0.5">
            <button
              onClick={() => setMyBookingsOpen(true)}
              className="rounded-lg p-1.5 text-slate-700 hover:bg-slate-100"
              title="My Bookings"
              aria-label="My Bookings"
            >
              <BookOpen className="h-4.5 w-4.5" />
            </button>
            <button
              onClick={() => {
                setMobileSearchOpen((v) => !v);
                document.getElementById('order-food')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="rounded-lg p-1.5 text-slate-700 hover:bg-slate-100"
              aria-label="Search Menu"
            >
              <Search className="h-4.5 w-4.5" />
            </button>
            <button
              onClick={() => setCartOpen(true)}
              className="relative rounded-lg p-1.5 text-slate-700 hover:bg-slate-100"
              aria-label="Cart"
            >
              <ShoppingCart className="h-4.5 w-4.5" />
              {cartCount > 0 && (
                <span className="absolute right-0 top-0 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C8A24B] px-1 text-[10px] font-bold text-[#131E3A]">
                  {cartCount}
                </span>
              )}
            </button>
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-1.5 text-slate-700 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 md:hidden">
          <div className="ml-auto flex h-full w-72 flex-col bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <BrandLogo compact />
              <button onClick={() => setMobileMenuOpen(false)} className="rounded-lg p-1.5 text-slate-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-6 flex flex-col gap-3 text-base font-medium text-slate-700">
              <a href="#stay" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-50">
                Stay &amp; Rooms
              </a>
              <a href="#dine-in" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-50">
                Dine-In Reservation
              </a>
              <a href="#order-food" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-50">
                Order Food Online
              </a>
              <a href="#offers" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-50">
                Exclusive Offers
              </a>
              <a href="#gallery" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-50">
                Gallery
              </a>
              <a href="#contact" onClick={() => setMobileMenuOpen(false)} className="rounded-lg px-3 py-2 hover:bg-slate-50">
                Contact &amp; Location
              </a>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  setMyBookingsOpen(true);
                }}
                className="rounded-lg px-3 py-2 text-left hover:bg-slate-50"
              >
                My Bookings &amp; Orders
              </button>
            </div>
            <div className="mt-auto space-y-2 border-t border-slate-100 pt-4">
              <Link
                to="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full rounded-xl bg-[#131E3A] py-2.5 text-center text-sm font-semibold text-white"
              >
                Admin Panel
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ==================== HERO SECTION ==================== */}
      <section className="relative">
        <div className="relative h-[220px] sm:h-[360px] lg:h-[480px] w-full overflow-hidden">
          <img
            src="/images/hero-split.jpg"
            alt="Saha Guest House Luxury Rooms and Gourmet Restaurant"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A]/45 via-[#0F172A]/35 to-[#0F172A]/70" />

          <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center text-white">
            {/* Desktop Hero Title (Reference Image 1) */}
            <h1 className="hidden md:block font-serif text-4xl lg:text-5xl xl:text-[54px] font-semibold tracking-tight drop-shadow-md">
              Where Luxury Meets Culinary Craft
            </h1>
            <p className="hidden md:block mt-3 max-w-2xl text-base lg:text-lg text-white/90 drop-shadow">
              Experience serene stays and gourmet dining, curated for your comfort.
            </p>

            {/* Mobile Hero Title (Reference Image 3) */}
            <h1 className="md:hidden font-serif text-[26px] font-semibold tracking-tight drop-shadow-md">
              Where Luxury Meets Taste
            </h1>
            <p className="md:hidden mt-1 text-xs font-medium text-white/90 tracking-wide">
              Guest House &amp; Restaurant • 5 Core Services
            </p>
          </div>
        </div>

        {/* Desktop Floating Quick-Action Bar (Reference Image 1) */}
        <div className="relative z-10 mx-auto hidden md:block max-w-5xl px-4 sm:px-6 -mt-16">
          <div className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_18px_40px_-15px_rgba(19,30,58,0.18)]">
            {/* 4 Mode Tabs */}
            <div className="grid grid-cols-4 border-b border-slate-100 px-4">
              {[
                { key: 'room', label: 'Book a Room', icon: <BedDouble className="h-4 w-4" /> },
                { key: 'table', label: 'Reserve a Table', icon: <UtensilsCrossed className="h-4 w-4" /> },
                { key: 'delivery', label: 'Home Delivery', icon: <Bike className="h-4 w-4" /> },
                { key: 'takeaway', label: 'Order Takeaway', icon: <ShoppingBag className="h-4 w-4" /> },
              ].map((tab) => {
                const active = heroTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    onClick={() => setHeroTab(tab.key as typeof heroTab)}
                    className={`flex items-center justify-center gap-2 border-b-2 py-3.5 text-sm font-semibold transition ${
                      active
                        ? 'border-[#131E3A] text-[#131E3A]'
                        : 'border-transparent text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* 4 Quick Action Columns matching Reference Image 1 */}
            <div className="grid grid-cols-4 gap-3 p-4">
              {/* Column 1: Check-In */}
              <div className={`rounded-xl p-2 transition ${heroTab === 'room' ? 'bg-slate-50 ring-1 ring-[#131E3A]/15' : ''}`}>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Check-In</label>
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="mb-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#131E3A]"
                />
                <button
                  onClick={refreshAvailability}
                  className="w-full rounded-lg bg-[#131E3A] py-2.5 text-xs font-semibold text-white transition hover:bg-[#1E2F5A]"
                >
                  Check Availability
                </button>
              </div>

              {/* Column 2: Date, Time, Guests */}
              <div className={`rounded-xl p-2 transition ${heroTab === 'table' ? 'bg-orange-50/40 ring-1 ring-[#DF6A38]/20' : ''}`}>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Date, Time, Guests</label>
                <div className="mb-2 grid grid-cols-2 gap-1.5">
                  <input
                    type="date"
                    value={tableDate}
                    onChange={(e) => setTableDate(e.target.value)}
                    className="rounded-lg border border-slate-200 px-2 py-1.5 text-[11px] font-medium text-slate-700 outline-none focus:border-[#DF6A38]"
                  />
                  <select
                    value={tableTime}
                    onChange={(e) => setTableTime(e.target.value)}
                    className="rounded-lg border border-slate-200 px-1.5 py-1.5 text-[11px] font-medium text-slate-700 outline-none focus:border-[#DF6A38]"
                  >
                    <option value="01:30 PM">01:30 PM</option>
                    <option value="07:30 PM">07:30 PM</option>
                    <option value="08:00 PM">08:00 PM</option>
                    <option value="08:30 PM">08:30 PM</option>
                  </select>
                </div>
                <button
                  onClick={() => setTableModalOpen(true)}
                  className="w-full rounded-lg bg-[#DF6A38] py-2.5 text-xs font-semibold text-white transition hover:bg-[#C8592A]"
                >
                  Book Table
                </button>
              </div>

              {/* Column 3: Enter Location / Home Delivery */}
              <div className={`rounded-xl p-2 transition ${heroTab === 'delivery' ? 'bg-slate-50 ring-1 ring-[#131E3A]/15' : ''}`}>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Enter Location</label>
                <input
                  type="text"
                  value={deliveryLocation}
                  onChange={(e) => setDeliveryLocation(e.target.value)}
                  placeholder="Area or street..."
                  className="mb-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700 outline-none focus:border-[#131E3A]"
                />
                <button
                  onClick={() => openMenuWithMode('Home Delivery')}
                  className="w-full rounded-lg border border-slate-200 bg-white py-2.5 text-xs font-semibold text-[#131E3A] transition hover:bg-slate-50"
                >
                  View Menu
                </button>
              </div>

              {/* Column 4: Pickup Time / Takeaway */}
              <div className={`rounded-xl p-2 transition ${heroTab === 'takeaway' ? 'bg-orange-50/40 ring-1 ring-[#DF6A38]/20' : ''}`}>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">Pickup Time</label>
                <select
                  value={pickupSlot}
                  onChange={(e) => setPickupSlot(e.target.value)}
                  className="mb-2 w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 outline-none focus:border-[#DF6A38]"
                >
                  <option value="In 25 mins">Ready in 25 mins</option>
                  <option value="01:30 PM">01:30 PM</option>
                  <option value="08:00 PM">08:00 PM</option>
                  <option value="09:00 PM">09:00 PM</option>
                </select>
                <button
                  onClick={() => openMenuWithMode('Takeaway')}
                  className="w-full rounded-lg bg-[#DF6A38] py-2.5 text-xs font-semibold text-white transition hover:bg-[#C8592A]"
                >
                  Order Now
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ==================== MOBILE "OUR 5 SERVICES" (Reference Image 3) ==================== */}
      <section className="md:hidden px-4 pt-5 pb-2">
        <div className="mb-3 flex items-center justify-center gap-3">
          <span className="h-px flex-1 bg-slate-200" />
          <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#131E3A]">
            Our 5 Services
          </h2>
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="space-y-2.5">
          {/* 1. Book a Room (Champagne Gold Highlight) */}
          <a
            href="#stay"
            className="flex items-center justify-between rounded-xl border-2 border-[#E8CF8E] bg-[#FCF8EC] px-3.5 py-3 shadow-sm transition active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#C8A24B]/15 text-[#9C7A26]">
                <BedDouble className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#131E3A]">1. Book a Room</div>
                <div className="text-[11px] text-slate-600">Bespoke rooms &amp; suites • From ₹3,999/night</div>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <ChevronRight className="h-4 w-4 text-slate-400" />
              <span className="rounded-full bg-[#C8A24B] px-2.5 py-0.5 text-[11px] font-bold text-white">
                Book
              </span>
            </div>
          </a>

          {/* 2. Food Order on Table */}
          <button
            onClick={() => openMenuWithMode('Dine-In')}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left shadow-xs transition active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-[#DF6A38]">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#131E3A]">2. Food Order on Table</div>
                <div className="text-[11px] text-slate-500">Order direct to your table while dining</div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>

          {/* 3. Home Delivery */}
          <button
            onClick={() => openMenuWithMode('Home Delivery')}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left shadow-xs transition active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-[#9C7A26]">
                <Bike className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#131E3A]">3. Home Delivery</div>
                <div className="text-[11px] text-slate-500">Hot gourmet food delivered to your door</div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>

          {/* 4. Food Order from Room */}
          <button
            onClick={() => openMenuWithMode('Room Service')}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left shadow-xs transition active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-[#131E3A]">
                <BedDouble className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#131E3A]">4. Food Order from Room</div>
                <div className="text-[11px] text-slate-500">In-room dining for guest house residents</div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>

          {/* 5. Customer Pickup */}
          <button
            onClick={() => openMenuWithMode('Takeaway')}
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left shadow-xs transition active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-50 text-[#DF6A38]">
                <ShoppingBag className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#131E3A]">5. Customer Pickup</div>
                <div className="text-[11px] text-slate-500">Order online &amp; collect takeaway</div>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-slate-400" />
          </button>
        </div>

        {/* Mobile Popular Dishes Quick Carousel/Grid (Reference Image 3) */}
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-serif text-lg font-semibold text-[#131E3A]">Popular Dishes</h3>
            <a href="#order-food" className="text-xs font-semibold text-[#9C7A26]">
              View All
            </a>
          </div>

          <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto pb-1">
            {['All Dishes', 'Chef Specials', 'Biryani', 'Thali', 'Desserts'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? 'border-[#C8A24B] bg-[#FCF8EC] text-[#9C7A26]'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {popularDishes.map((dish) => {
              const inCart = cart.find((c) => c.menu_item_id === dish.id);
              return (
                <div
                  key={dish.id}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs"
                >
                  <img src={dish.image_url} alt={dish.name} className="h-28 w-full object-cover" />
                  <div className="p-2.5">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-sm border ${
                          dish.is_veg ? 'border-emerald-600' : 'border-rose-600'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            dish.is_veg ? 'bg-emerald-600' : 'bg-rose-600'
                          }`}
                        />
                      </span>
                      <span className="truncate text-xs font-bold text-[#131E3A]">{dish.name}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500">
                      <span>{dish.rating.toFixed(1)}</span>
                      <Star className="h-3 w-3 fill-[#C8A24B] text-[#C8A24B]" />
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-sm font-bold text-[#131E3A]">₹{dish.price}</span>
                      {inCart ? (
                        <div className="flex items-center gap-1.5 rounded-md bg-[#FCF8EC] border border-[#E8CF8E] px-1.5 py-0.5">
                          <button onClick={() => updateCartQty(dish.id, -1)} className="text-[#9C7A26]">
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="text-xs font-bold text-[#131E3A]">{inCart.qty}</span>
                          <button onClick={() => updateCartQty(dish.id, 1)} className="text-[#9C7A26]">
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(dish)}
                          className="rounded-md bg-[#C8A24B] px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-[#B08C38]"
                        >
                          + Add
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ==================== DESKTOP "EXPLORE OUR EXPERIENCES" (Reference Image 1) ==================== */}
      <section className="hidden md:block mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-14 pb-10">
        <div className="mb-10 text-center">
          <h2 className="font-serif text-3xl font-semibold text-[#131E3A]">Explore Our Experiences</h2>
          <p className="mt-2 text-sm text-slate-500">
            Seamless luxury hospitality — whether you are staying overnight or dining with family
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1: Luxury Rooms */}
          <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div>
              <div className="relative h-44 overflow-hidden rounded-xl">
                <img
                  src="/images/room-deluxe.jpg"
                  alt="Luxury Rooms"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#131E3A] shadow-xs">
                  LUXURY ROOMS
                </span>
              </div>
              <h3 className="mt-4 font-serif text-lg font-semibold text-[#131E3A]">Stay With Us</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Luxury Rooms &amp; Suites starting from ₹3,999/night with breakfast
              </p>
            </div>
            <a
              href="#stay"
              className="mt-4 block w-full rounded-lg bg-[#131E3A] py-2.5 text-center text-xs font-semibold text-white transition hover:bg-[#1E2F5A]"
            >
              Explore Rooms
            </a>
          </div>

          {/* Card 2: Reserve a Table */}
          <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div>
              <div className="relative h-44 overflow-hidden rounded-xl">
                <img
                  src="/images/exp-dinein.jpg"
                  alt="Reserve a Table"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#DF6A38] shadow-xs">
                  RESERVE A TABLE
                </span>
              </div>
              <h3 className="mt-4 font-serif text-lg font-semibold text-[#131E3A]">Reserve a Table</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Dine-In experience with family &amp; friends, instant table booking
              </p>
            </div>
            <button
              onClick={() => setTableModalOpen(true)}
              className="mt-4 block w-full rounded-lg bg-[#DF6A38] py-2.5 text-center text-xs font-semibold text-white transition hover:bg-[#C8592A]"
            >
              Book Table
            </button>
          </div>

          {/* Card 3: Order Home Delivery */}
          <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div>
              <div className="relative h-44 overflow-hidden rounded-xl">
                <img
                  src="/images/exp-delivery.jpg"
                  alt="Order Home Delivery"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#DF6A38] shadow-xs">
                  DELIVERY
                </span>
              </div>
              <h3 className="mt-4 font-serif text-lg font-semibold text-[#131E3A]">Order Home Delivery</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Hot, fresh gourmet food delivered straight to your doorstep
              </p>
            </div>
            <button
              onClick={() => openMenuWithMode('Home Delivery')}
              className="mt-4 block w-full rounded-lg bg-[#DF6A38] py-2.5 text-center text-xs font-semibold text-white transition hover:bg-[#C8592A]"
            >
              Order Delivery
            </button>
          </div>

          {/* Card 4: Takeaway & Pick-Up */}
          <div className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
            <div>
              <div className="relative h-44 overflow-hidden rounded-xl">
                <img
                  src="/images/exp-takeaway.jpg"
                  alt="Takeaway & Pick-Up"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#9C7A26] shadow-xs">
                  TAKEAWAY &amp; PICK-UP
                </span>
              </div>
              <h3 className="mt-4 font-serif text-lg font-semibold text-[#131E3A]">Takeaway &amp; Pick-Up</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Order online and pick up fresh from our restaurant counter
              </p>
            </div>
            <button
              onClick={() => openMenuWithMode('Takeaway')}
              className="mt-4 block w-full rounded-lg bg-[#DF6A38] py-2.5 text-center text-xs font-semibold text-white transition hover:bg-[#C8592A]"
            >
              Order Takeaway
            </button>
          </div>
        </div>
      </section>

      {/* ==================== STAY WITH US: ROOMS & BOOKING ==================== */}
      <section id="stay" className="bg-[#F8F9FB] py-12 md:py-16 border-y border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E8CF8E] bg-[#FCF8EC] px-3 py-1 text-xs font-bold text-[#9C7A26]">
                <BedDouble className="h-3.5 w-3.5" /> 24 Curated Rooms &amp; Suites
              </span>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-[#131E3A]">
                Stay With Us
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Check live room availability and reserve instantly with zero booking fees.
              </p>
            </div>

            {/* Availability Date Picker Bar */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
              <div className="flex items-center gap-1.5 px-2">
                <Calendar className="h-4 w-4 text-slate-400" />
                <input
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="text-xs font-semibold text-[#131E3A] outline-none"
                />
              </div>
              <span className="text-slate-300">→</span>
              <div className="flex items-center gap-1.5 px-2">
                <input
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="text-xs font-semibold text-[#131E3A] outline-none"
                />
              </div>
              <select
                value={guestCount}
                onChange={(e) => setGuestCount(Number(e.target.value))}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none"
              >
                {[1, 2, 3, 4].map((g) => (
                  <option key={g} value={g}>
                    {g} Guest{g > 1 ? 's' : ''}
                  </option>
                ))}
              </select>
              <button
                onClick={refreshAvailability}
                className="rounded-lg bg-[#131E3A] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1E2F5A]"
              >
                Check Dates
              </button>
            </div>
          </div>

          {/* Room Type Tabs */}
          <div className="no-scrollbar mb-6 flex gap-2 overflow-x-auto pb-1">
            {ROOM_TYPES.map((rt) => (
              <button
                key={rt}
                onClick={() => setRoomTypeFilter(rt)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  roomTypeFilter === rt
                    ? 'bg-[#131E3A] text-white shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {rt}
              </button>
            ))}
          </div>

          {/* Room Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedRooms.map((room) => {
              const available = room.isAvailableForDates !== false;
              return (
                <div
                  key={room.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
                >
                  <div>
                    <div className="relative h-52 overflow-hidden">
                      <img src={room.image_url} alt={room.room_type} className="h-full w-full object-cover" />
                      <div className="absolute left-3 top-3 flex items-center gap-2">
                        <span className="rounded-full bg-[#131E3A]/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
                          Room {room.room_number}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            available
                              ? 'bg-emerald-500/95 text-white'
                              : 'bg-amber-500/95 text-white'
                          }`}
                        >
                          {available ? 'Available' : room.status}
                        </span>
                      </div>
                      <div className="absolute bottom-3 right-3 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold text-[#131E3A] shadow">
                        ₹{room.price_per_night.toLocaleString('en-IN')}{' '}
                        <span className="font-normal text-slate-500">/night</span>
                      </div>
                    </div>

                    <div className="p-5">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-xl font-semibold text-[#131E3A]">{room.room_type}</h3>
                        <span className="text-xs font-medium text-slate-500">
                          {room.size_sqft} sq.ft • Max {room.max_guests}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-600">{room.description}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {room.amenities.split(',').slice(0, 4).map((am) => (
                          <span
                            key={am}
                            className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            {am.trim() === 'Wi-Fi' && <Wifi className="h-3 w-3" />}
                            {am.trim() === 'Breakfast' && <Coffee className="h-3 w-3" />}
                            {am.trim()}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 px-5 py-3.5">
                    <button
                      onClick={() => setSelectedRoom(room)}
                      className={`w-full rounded-xl py-2.5 text-sm font-semibold transition ${
                        available
                          ? 'bg-[#131E3A] text-white hover:bg-[#1E2F5A]'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {available ? `Book Room ${room.room_number}` : 'Check Alternate Dates'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredRooms.length > 6 && (
            <div className="mt-8 text-center">
              <button
                onClick={() => setShowAllRooms((v) => !v)}
                className="rounded-xl border border-slate-300 bg-white px-6 py-2.5 text-sm font-semibold text-[#131E3A] transition hover:bg-slate-50"
              >
                {showAllRooms ? 'Show Featured Rooms' : `View All ${filteredRooms.length} Rooms`}
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ==================== RESTAURANT MENU & ONLINE ORDERING ==================== */}
      <section id="order-food" className="py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DF6A38]/10 px-3 py-1 text-xs font-bold text-[#DF6A38]">
                <UtensilsCrossed className="h-3.5 w-3.5" /> Saha Culinary Kitchen
              </span>
              <h2 className="mt-2 font-serif text-2xl sm:text-3xl font-semibold text-[#131E3A]">
                Gourmet Menu &amp; Online Ordering
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Order directly to your dining table, guest room, doorstep, or counter pickup.
              </p>
            </div>

            {/* Service Mode Switcher */}
            <div className="flex flex-wrap items-center gap-2">
              {(['Dine-In', 'Home Delivery', 'Room Service', 'Takeaway'] as OrderType[]).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setOrderType(mode)}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                    orderType === mode
                      ? 'bg-[#DF6A38] text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {MENU_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold transition ${
                    selectedCategory === cat
                      ? 'border-[#C8A24B] bg-[#FCF8EC] text-[#9C7A26]'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setVegOnly((v) => !v)}
                className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                  vegOnly
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-600'
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
                Pure Veg
              </button>
              <div className="relative flex-1 sm:w-56">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Search dishes..."
                  className="w-full rounded-lg border border-slate-200 py-2 pl-8 pr-3 text-xs outline-none focus:border-[#131E3A]"
                />
              </div>
            </div>
          </div>

          {/* Menu Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredMenu.map((item) => {
              const inCart = cart.find((c) => c.menu_item_id === item.id);
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition hover:shadow-md"
                >
                  <div>
                    <div className="relative h-44 overflow-hidden">
                      <img src={item.image_url} alt={item.name} className="h-full w-full object-cover" />
                      {item.is_popular === 1 && (
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-[#131E3A]/90 px-2.5 py-0.5 text-[10px] font-bold text-[#E8CF8E]">
                          Bestseller
                        </span>
                      )}
                      <span className="absolute bottom-2.5 right-2.5 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-slate-700 shadow-xs">
                        {item.prep_time}
                      </span>
                    </div>

                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                              item.is_veg ? 'border-emerald-600' : 'border-rose-600'
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                item.is_veg ? 'bg-emerald-600' : 'bg-rose-600'
                              }`}
                            />
                          </span>
                          <h3 className="font-semibold text-[#131E3A] leading-snug">{item.name}</h3>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-[#FCF8EC] px-1.5 py-0.5 text-[11px] font-bold text-[#9C7A26]">
                          {item.rating.toFixed(1)} <Star className="h-3 w-3 fill-[#C8A24B] text-[#C8A24B]" />
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-xs text-slate-500">{item.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3">
                    <span className="text-base font-bold text-[#131E3A]">₹{item.price}</span>
                    {inCart ? (
                      <div className="flex items-center gap-2 rounded-lg border border-[#E8CF8E] bg-[#FCF8EC] px-2.5 py-1">
                        <button
                          onClick={() => updateCartQty(item.id, -1)}
                          className="text-[#9C7A26] hover:text-[#131E3A]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-[16px] text-center text-xs font-bold text-[#131E3A]">
                          {inCart.qty}
                        </span>
                        <button
                          onClick={() => updateCartQty(item.id, 1)}
                          className="text-[#9C7A26] hover:text-[#131E3A]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => addToCart(item)}
                        className="rounded-lg bg-[#C8A24B] px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-[#B08C38]"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {cartCount > 0 && (
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-[#E8CF8E] bg-[#FCF8EC] p-4 shadow-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#131E3A] text-white">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#131E3A]">
                    {cartCount} item{cartCount > 1 ? 's' : ''} in cart • {orderType}
                  </div>
                  <div className="text-xs text-slate-600">
                    Total: ₹{cart.reduce((s, i) => s + i.price * i.qty, 0).toLocaleString('en-IN')} + taxes
                  </div>
                </div>
              </div>
              <button
                onClick={() => setCartOpen(true)}
                className="w-full sm:w-auto rounded-xl bg-[#DF6A38] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#C8592A]"
              >
                Review &amp; Place Order
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ==================== DINE-IN TABLE RESERVATION BANNER ==================== */}
      <section id="dine-in" className="bg-[#131E3A] py-14 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-2 items-center gap-10 px-4 sm:px-6 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-[#E8CF8E]">
              <Sparkles className="h-3.5 w-3.5" /> Fine Dining &amp; Family Banquets
            </span>
            <h2 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold">
              Reserve Your Table at Saha Dining Room
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              Whether it’s an intimate candlelight dinner, Sunday family lunch, or celebration banquet,
              reserve your preferred seating in seconds and pre-order straight to your table.
            </p>
            <div className="mt-6 flex flex-wrap gap-4 text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#DF6A38]" /> Open Daily: 7:30 AM – 11:00 PM
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#C8A24B]" /> Private Dining for up to 16 Guests
              </div>
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                onClick={() => setTableModalOpen(true)}
                className="rounded-xl bg-[#DF6A38] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#C8592A]"
              >
                Book a Table Now
              </button>
              <button
                onClick={() => openMenuWithMode('Dine-In')}
                className="rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                Order to Table
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/15 shadow-2xl">
            <img src="/images/exp-dinein.jpg" alt="Saha Dining Experience" className="h-72 sm:h-80 w-full object-cover" />
          </div>
        </div>
      </section>

      {/* ==================== EXCLUSIVE OFFERS ==================== */}
      <section id="offers" className="bg-[#F8F9FB] py-12 md:py-16 border-b border-slate-200/70">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#131E3A]">
              Exclusive Stay &amp; Dining Offers
            </h2>
            <p className="mt-1 text-sm text-slate-500">Curated value packages when you book directly with us</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {offers.map((offer) => (
              <div
                key={offer.id}
                className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
              >
                <div>
                  <div className="relative h-44 overflow-hidden">
                    <img src={offer.image_url} alt={offer.title} className="h-full w-full object-cover" />
                    <span className="absolute left-3 top-3 rounded-full bg-[#131E3A] px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#E8CF8E]">
                      {offer.badge}
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="text-xs font-bold uppercase tracking-wider text-[#DF6A38]">
                      {offer.discount_text}
                    </div>
                    <h3 className="mt-1 font-serif text-lg font-semibold text-[#131E3A]">{offer.title}</h3>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">{offer.description}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                  <span className="font-mono text-xs font-bold text-[#131E3A]">CODE: {offer.code}</span>
                  <button
                    onClick={() => handleCopyCode(offer.code)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#131E3A] hover:bg-slate-50"
                  >
                    {copiedCode === offer.code ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" /> Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== GALLERY ==================== */}
      <section id="gallery" className="py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 text-center">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[#131E3A]">Inside Saha Guest House</h2>
            <p className="mt-1 text-sm text-slate-500">A glimpse into our serene guest suites and artisan kitchen</p>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            {[
              { src: '/images/room-deluxe.jpg', label: 'Deluxe Sanctuary' },
              { src: '/images/dish-biryani.jpg', label: 'Awadhi Dum Biryani' },
              { src: '/images/exp-dinein.jpg', label: 'Evening Fine Dining' },
              { src: '/images/dish-thali.jpg', label: 'Royal Paneer Thali' },
              { src: '/images/dish-butter-chicken.jpg', label: 'Butter Chicken & Naan' },
              { src: '/images/dish-tandoori.jpg', label: 'Clay Tandoor Platters' },
              { src: '/images/exp-delivery.jpg', label: 'Fresh Packed Delivery' },
              { src: '/images/dish-dessert.jpg', label: 'Saffron Gulab Jamun' },
            ].map((img) => (
              <div key={img.label} className="group relative h-40 sm:h-52 overflow-hidden rounded-2xl">
                <img
                  src={img.src}
                  alt={img.label}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80" />
                <span className="absolute bottom-3 left-3 text-xs font-semibold text-white">{img.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ==================== CONTACT & LOCATION ==================== */}
      <section id="contact" className="bg-[#F8F9FB] py-12 md:py-16 border-t border-slate-200/70">
        <div className="mx-auto grid max-w-7xl grid-cols-1 lg:grid-cols-2 gap-8 px-4 sm:px-6 lg:px-8">
          <div className="space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#DF6A38]">Get In Touch</span>
              <h2 className="mt-1 font-serif text-3xl font-semibold text-[#131E3A]">Visit Saha Guest House</h2>
              <p className="mt-2 text-sm text-slate-600">
                24/7 front desk assistance, group room blocks, corporate stays, and private catering inquiries.
              </p>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#DF6A38]" />
                <div>
                  <div className="text-sm font-semibold text-[#131E3A]">Address</div>
                  <div className="text-xs text-slate-600">
                    {settings?.address || '24 Park Street Enclave, Ballygunge, Kolkata 700019'}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#131E3A]" />
                <div>
                  <div className="text-sm font-semibold text-[#131E3A]">Reception &amp; Food Desk</div>
                  <div className="text-xs text-slate-600">{phoneDisplay}</div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#C8A24B]" />
                <div>
                  <div className="text-sm font-semibold text-[#131E3A]">Reservations Email</div>
                  <div className="text-xs text-slate-600">
                    {settings?.email || 'reservations@sahaguesthouse.com'}
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <div>
                  <div className="text-sm font-semibold text-[#131E3A]">Check-In / Check-Out</div>
                  <div className="text-xs text-slate-600">
                    Check-In: {settings?.checkInTime || '12:00 PM'} • Check-Out: {settings?.checkOutTime || '11:00 AM'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <form
            onSubmit={handleContactSubmit}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
          >
            <h3 className="font-serif text-xl font-semibold text-[#131E3A]">Send a Message</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                value={contactForm.name}
                onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                placeholder="Your Name *"
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#131E3A]"
              />
              <input
                type="tel"
                required
                value={contactForm.phone}
                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                placeholder="Phone Number *"
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#131E3A]"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="email"
                value={contactForm.email}
                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                placeholder="Email Address"
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#131E3A]"
              />
              <select
                value={contactForm.subject}
                onChange={(e) => setContactForm({ ...contactForm, subject: e.target.value })}
                className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#131E3A]"
              >
                <option>Room &amp; Event Inquiry</option>
                <option>Group / Corporate Booking</option>
                <option>Restaurant Banquet / Catering</option>
                <option>Feedback &amp; Support</option>
              </select>
            </div>
            <textarea
              rows={3}
              required
              value={contactForm.message}
              onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
              placeholder="How can we make your stay or dining memorable?"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#131E3A]"
            />
            {contactSent && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="h-4 w-4" /> Inquiry received! Our front desk team will reach out shortly.
              </div>
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#131E3A] py-3 text-sm font-semibold text-white transition hover:bg-[#1E2F5A]"
            >
              Send Inquiry
            </button>
          </form>
        </div>
      </section>

      {/* ==================== FOOTER ==================== */}
      <footer className="bg-[#0F172A] py-10 text-slate-300">
        <div className="mx-auto flex max-w-7xl flex-col md:flex-row items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <BrandLogo variant="dark" />
          <div className="flex flex-wrap items-center justify-center gap-6 text-xs">
            <a href="#stay" className="hover:text-white">Rooms &amp; Suites</a>
            <a href="#dine-in" className="hover:text-white">Reserve Table</a>
            <a href="#order-food" className="hover:text-white">Restaurant Menu</a>
            <a href="#offers" className="hover:text-white">Offers</a>
            <button onClick={() => setMyBookingsOpen(true)} className="hover:text-white">
              Track Booking
            </button>
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 font-semibold text-[#E8CF8E] hover:bg-slate-800"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Admin Dashboard
            </Link>
          </div>
          <p className="text-xs text-slate-500">© 2026 Saha Guest House &amp; Restaurant</p>
        </div>
      </footer>

      {/* ==================== MOBILE STICKY BOTTOM NAV (Reference Image 3) ==================== */}
      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white py-2 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] md:hidden">
        <a
          href={`tel:${phoneDisplay.replace(/\s+/g, '')}`}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-600"
        >
          <Phone className="h-4.5 w-4.5 text-[#131E3A]" />
          <span>Call</span>
        </a>
        <a
          href={`https://wa.me/${whatsappNumber}`}
          target="_blank"
          rel="noreferrer"
          className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-600"
        >
          <div className="relative">
            <MessageCircle className="h-4.5 w-4.5 text-emerald-600" />
            <span className="absolute -right-2 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#C8A24B] text-[9px] font-bold text-white">
              1
            </span>
          </div>
          <span>WhatsApp</span>
        </a>
        <a
          href="#order-food"
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-600"
        >
          <BookOpen className="h-4.5 w-4.5 text-[#131E3A]" />
          <span>Menu</span>
        </a>
        <button
          onClick={() => setCartOpen(true)}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#131E3A]"
        >
          <div className="relative">
            <ShoppingCart className="h-4.5 w-4.5" />
            {cartCount > 0 && (
              <span className="absolute -right-2 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[#C8A24B] px-1 text-[9px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </div>
          <span>Cart ({cartCount})</span>
        </button>
      </div>

      {/* ==================== MODALS & DRAWERS ==================== */}
      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        orderType={orderType}
        onChangeOrderType={setOrderType}
        onUpdateQty={updateCartQty}
        onClearCart={() => setCart([])}
      />

      <RoomBookingModal
        room={selectedRoom}
        defaultCheckIn={checkIn}
        defaultCheckOut={checkOut}
        defaultGuests={guestCount}
        onClose={() => setSelectedRoom(null)}
        onBooked={() => refreshAvailability()}
      />

      <TableReserveModal
        isOpen={tableModalOpen}
        onClose={() => setTableModalOpen(false)}
        defaultDate={tableDate}
        defaultTime={tableTime}
        defaultGuests={tableGuests}
      />

      <MyBookingsModal
        isOpen={myBookingsOpen}
        onClose={() => setMyBookingsOpen(false)}
      />
    </div>
  );
};
