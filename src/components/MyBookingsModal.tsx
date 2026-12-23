import React, { useState } from 'react';
import { X, Search, BedDouble, UtensilsCrossed, ShoppingBag, Loader2 } from 'lucide-react';
import { api } from '../api';
import type { FoodOrder, RoomBooking, TableReservation } from '../types';

interface MyBookingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MyBookingsModal: React.FC<MyBookingsModalProps> = ({ isOpen, onClose }) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [results, setResults] = useState<{
    bookings: RoomBooking[];
    reservations: TableReservation[];
    orders: FoodOrder[];
  }>({ bookings: [], reservations: [], orders: [] });

  if (!isOpen) return null;

  const handleSearch = async (e?: React.FormEvent, preset?: string) => {
    e?.preventDefault();
    const q = (preset ?? query).trim();
    if (!q) return;
    if (preset) setQuery(preset);
    setLoading(true);
    try {
      const data = await api.lookupRecords(q);
      setResults(data);
      setSearched(true);
    } finally {
      setLoading(false);
    }
  };

  const totalCount =
    results.bookings.length + results.reservations.length + results.orders.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
      <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h3 className="font-serif text-xl font-semibold text-[#131E3A]">My Bookings &amp; Live Orders</h3>
            <p className="text-xs text-slate-500">
              Enter your Booking ID, Order ID, Name, or Phone Number to track live status
            </p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-4">
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. #BK-1041, #ORD-8492, or +91 98301..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#131E3A]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-[#131E3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D2D54]"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Track'}
            </button>
          </form>
          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>Quick demo lookup:</span>
            {['#BK-1041', '#ORD-8492', 'Priya Sen'].map((demo) => (
              <button
                key={demo}
                type="button"
                onClick={() => handleSearch(undefined, demo)}
                className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 font-medium text-[#131E3A] hover:border-[#DF6A38] hover:text-[#DF6A38]"
              >
                {demo}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {!searched ? (
            <div className="py-10 text-center text-sm text-slate-500">
              Search above to view your active room reservations, dining tables, or kitchen orders.
            </div>
          ) : totalCount === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No records found matching <strong>"{query}"</strong>. Please verify your ID or phone number.
            </div>
          ) : (
            <>
              {results.bookings.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <BedDouble className="h-4 w-4 text-[#131E3A]" /> Room Bookings ({results.bookings.length})
                  </h4>
                  {results.bookings.map((b) => (
                    <div
                      key={b.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#131E3A]">{b.booking_code}</span>
                          <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
                            {b.status}
                          </span>
                        </div>
                        <div className="mt-1 font-semibold text-slate-900">
                          Room {b.room_number} — {b.room_type} ({b.guest_name})
                        </div>
                        <div className="text-xs text-slate-500">
                          {b.check_in} → {b.check_out} ({b.nights} night{b.nights > 1 ? 's' : ''})
                        </div>
                      </div>
                      <div className="text-right font-bold text-[#131E3A]">
                        ₹{b.total_amount.toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {results.orders.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <ShoppingBag className="h-4 w-4 text-[#DF6A38]" /> Food Orders ({results.orders.length})
                  </h4>
                  {results.orders.map((o) => (
                    <div
                      key={o.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#131E3A]">{o.order_code}</span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              o.status === 'Ready' || o.status === 'Delivered' || o.status === 'Completed'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {o.status}
                          </span>
                        </div>
                        <div className="mt-1 font-semibold text-slate-900">{o.items_summary}</div>
                        <div className="text-xs text-slate-500">
                          {o.order_type} • {o.source_label}
                        </div>
                      </div>
                      <div className="text-right font-bold text-[#131E3A]">
                        ₹{o.total_amount.toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {results.reservations.length > 0 && (
                <div className="space-y-2.5">
                  <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <UtensilsCrossed className="h-4 w-4 text-[#C8A24B]" /> Table Reservations (
                    {results.reservations.length})
                  </h4>
                  {results.reservations.map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#131E3A]">{r.reservation_code}</span>
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            {r.status}
                          </span>
                        </div>
                        <div className="mt-1 font-semibold text-slate-900">
                          {r.table_number} • {r.guests_count} Guests ({r.guest_name})
                        </div>
                        <div className="text-xs text-slate-500">
                          {r.reservation_date} at {r.time_slot}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
