import React, { useState, useEffect } from 'react';
import { X, Calendar, Users, CheckCircle2, Loader2, UtensilsCrossed, BedDouble } from 'lucide-react';
import { api } from '../api';
import type { Room, RoomBooking, TableReservation } from '../types';

interface RoomBookingModalProps {
  room: Room | null;
  defaultCheckIn: string;
  defaultCheckOut: string;
  defaultGuests: number;
  onClose: () => void;
  onBooked?: (booking: RoomBooking) => void;
}

export const RoomBookingModal: React.FC<RoomBookingModalProps> = ({
  room,
  defaultCheckIn,
  defaultCheckOut,
  defaultGuests,
  onClose,
  onBooked,
}) => {
  const [checkIn, setCheckIn] = useState(defaultCheckIn);
  const [checkOut, setCheckOut] = useState(defaultCheckOut);
  const [guestsCount, setGuestsCount] = useState(defaultGuests);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<RoomBooking | null>(null);

  useEffect(() => {
    setCheckIn(defaultCheckIn);
    setCheckOut(defaultCheckOut);
    setGuestsCount(defaultGuests);
    setConfirmed(null);
    setError('');
  }, [room, defaultCheckIn, defaultCheckOut, defaultGuests]);

  if (!room) return null;

  const d1 = new Date(checkIn);
  const d2 = new Date(checkOut);
  const nights = Math.max(1, Math.round((d2.getTime() - d1.getTime()) / 86400000) || 1);
  const totalAmount = nights * room.price_per_night;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (d2 <= d1) {
      setError('Check-out date must be after check-in date.');
      return;
    }
    setSubmitting(true);
    try {
      const booking = await api.createBooking({
        room_id: room.id,
        guest_name: guestName.trim(),
        guest_phone: guestPhone.trim(),
        guest_email: guestEmail.trim(),
        check_in: checkIn,
        check_out: checkOut,
        guests_count: guestsCount,
        special_requests: specialRequests.trim(),
      });
      setConfirmed(booking);
      onBooked?.(booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
      <div className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 z-20 rounded-lg bg-white/95 p-1.5 text-slate-700 shadow-md hover:bg-white"
          aria-label="Close room booking modal"
        >
          <X className="h-5 w-5" />
        </button>

        {confirmed ? (
          <div className="p-7 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <span className="inline-block rounded-full border border-[#E8CF8E] bg-[#FCF8EC] px-3 py-1 text-xs font-bold text-[#9C7A26]">
              Booking ID: {confirmed.booking_code}
            </span>
            <h3 className="font-serif text-2xl font-semibold text-[#131E3A]">Room Reserved!</h3>
            <p className="text-sm text-slate-600">
              Room <strong>{confirmed.room_number}</strong> ({confirmed.room_type}) is confirmed for{' '}
              <strong>{confirmed.guest_name}</strong>.
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Check-In</span>
                <span className="font-semibold">{confirmed.check_in} (12:00 PM)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Check-Out</span>
                <span className="font-semibold">{confirmed.check_out} (11:00 AM)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Duration</span>
                <span className="font-semibold">{confirmed.nights} night(s)</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-[#131E3A]">
                <span>Total Amount</span>
                <span>₹{confirmed.total_amount.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-full rounded-xl bg-[#131E3A] py-2.5 text-sm font-semibold text-white hover:bg-[#1C2C54]"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="relative h-44 w-full overflow-hidden">
              <img src={room.image_url} alt={room.room_type} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#131E3A]/85 via-[#131E3A]/20 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex items-end justify-between text-white">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-semibold backdrop-blur-sm">
                    <BedDouble className="h-3 w-3" /> Room {room.room_number} • Floor {room.floor}
                  </span>
                  <h3 className="mt-1 font-serif text-xl font-semibold">{room.room_type}</h3>
                </div>
                <div className="text-right">
                  <div className="text-lg font-bold">₹{room.price_per_night.toLocaleString('en-IN')}</div>
                  <div className="text-[11px] text-white/80">per night</div>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 p-6">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
                    <Calendar className="h-3.5 w-3.5" /> Check-In
                  </label>
                  <input
                    type="date"
                    required
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
                    <Calendar className="h-3.5 w-3.5" /> Check-Out
                  </label>
                  <input
                    type="date"
                    required
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Guest full name"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    placeholder="+91 98300..."
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Email (Optional)</label>
                  <input
                    type="email"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="guest@example.com"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
                <div>
                  <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-600">
                    <Users className="h-3.5 w-3.5" /> Guests
                  </label>
                  <select
                    value={guestsCount}
                    onChange={(e) => setGuestsCount(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                  >
                    {Array.from({ length: room.max_guests }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n} Guest{n > 1 ? 's' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Special Requests</label>
                <input
                  type="text"
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Early check-in, airport pickup, extra pillow..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-[#FCF8EC] border border-[#E8CF8E] px-4 py-3 text-sm">
                <div>
                  <div className="font-semibold text-[#131E3A]">
                    {nights} Night{nights > 1 ? 's' : ''} Stay
                  </div>
                  <div className="text-xs text-slate-600">Includes complimentary breakfast</div>
                </div>
                <div className="text-right font-serif text-xl font-bold text-[#131E3A]">
                  ₹{totalAmount.toLocaleString('en-IN')}
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#131E3A] py-3 text-sm font-semibold text-white transition hover:bg-[#1E2F5A] disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Confirming...
                  </>
                ) : (
                  'Confirm Room Booking'
                )}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

interface TableReserveModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultDate?: string;
  defaultTime?: string;
  defaultGuests?: number;
  onReserved?: (res: TableReservation) => void;
}

export const TableReserveModal: React.FC<TableReserveModalProps> = ({
  isOpen,
  onClose,
  defaultDate,
  defaultTime,
  defaultGuests = 4,
  onReserved,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(defaultDate || today);
  const [timeSlot, setTimeSlot] = useState(defaultTime || '08:00 PM');
  const [guestsCount, setGuestsCount] = useState(defaultGuests);
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [occasion, setOccasion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<TableReservation | null>(null);

  useEffect(() => {
    if (defaultDate) setDate(defaultDate);
    if (defaultTime) setTimeSlot(defaultTime);
    if (defaultGuests) setGuestsCount(defaultGuests);
  }, [defaultDate, defaultTime, defaultGuests]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const created = await api.createReservation({
        guest_name: guestName.trim(),
        guest_phone: guestPhone.trim(),
        reservation_date: date,
        time_slot: timeSlot,
        guests_count: guestsCount,
        occasion: occasion.trim(),
      });
      setConfirmed(created);
      onReserved?.(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reserve table');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setConfirmed(null);
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
        <button
          onClick={resetAndClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
        >
          <X className="h-5 w-5" />
        </button>

        {confirmed ? (
          <div className="space-y-4 py-2 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <span className="inline-block rounded-full border border-[#E8CF8E] bg-[#FCF8EC] px-3 py-1 text-xs font-bold text-[#9C7A26]">
              {confirmed.reservation_code} • {confirmed.table_number}
            </span>
            <h3 className="font-serif text-2xl font-semibold text-[#131E3A]">Table Reserved!</h3>
            <p className="text-sm text-slate-600">
              We look forward to hosting <strong>{confirmed.guest_name}</strong> ({confirmed.guests_count} guests) on{' '}
              <strong>{confirmed.reservation_date}</strong> at <strong>{confirmed.time_slot}</strong>.
            </p>
            <button
              onClick={resetAndClose}
              className="w-full rounded-xl bg-[#DF6A38] py-2.5 text-sm font-semibold text-white hover:bg-[#C8592A]"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#DF6A38]/15 text-[#DF6A38]">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#131E3A]">Reserve a Table</h3>
                <p className="text-xs text-slate-500">Saha Gourmet Dining Room</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Date</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#DF6A38]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Time Slot</label>
                <select
                  value={timeSlot}
                  onChange={(e) => setTimeSlot(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#DF6A38]"
                >
                  {['12:30 PM', '01:30 PM', '02:30 PM', '07:00 PM', '07:30 PM', '08:00 PM', '08:30 PM', '09:30 PM'].map(
                    (slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Party Size</label>
                <select
                  value={guestsCount}
                  onChange={(e) => setGuestsCount(Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#DF6A38]"
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} Guest{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Occasion</label>
                <input
                  type="text"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  placeholder="Dinner, Birthday..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#DF6A38]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Your Name *</label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#DF6A38]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600">Phone *</label>
                <input
                  type="tel"
                  required
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  placeholder="+91 98300..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#DF6A38]"
                />
              </div>
            </div>

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#DF6A38] py-3 text-sm font-semibold text-white transition hover:bg-[#C8592A] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Reserving...
                </>
              ) : (
                'Confirm Table Reservation'
              )}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
