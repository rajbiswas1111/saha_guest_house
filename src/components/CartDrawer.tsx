import React, { useState } from 'react';
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  UtensilsCrossed,
  Bike,
  BedDouble,
  Clock,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { api } from '../api';
import type { CartItem, FoodOrder, OrderType } from '../types';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  items: CartItem[];
  orderType: OrderType;
  onChangeOrderType: (type: OrderType) => void;
  onUpdateQty: (menuItemId: number, delta: number) => void;
  onClearCart: () => void;
  onOrderSuccess?: (order: FoodOrder) => void;
}

const ORDER_MODES: Array<{ type: OrderType; label: string; icon: React.ReactNode }> = [
  { type: 'Dine-In', label: 'Table Order', icon: <UtensilsCrossed className="h-3.5 w-3.5" /> },
  { type: 'Home Delivery', label: 'Delivery', icon: <Bike className="h-3.5 w-3.5" /> },
  { type: 'Room Service', label: 'Room Service', icon: <BedDouble className="h-3.5 w-3.5" /> },
  { type: 'Takeaway', label: 'Takeaway', icon: <ShoppingBag className="h-3.5 w-3.5" /> },
];

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  items,
  orderType,
  onChangeOrderType,
  onUpdateQty,
  onClearCart,
  onOrderSuccess,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [tableNumber, setTableNumber] = useState('Table 4');
  const [roomNumber, setRoomNumber] = useState('101');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [pickupTime, setPickupTime] = useState('25 mins');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmedOrder, setConfirmedOrder] = useState<FoodOrder | null>(null);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const gst = Math.round(subtotal * 0.05);
  const deliveryFee = orderType === 'Home Delivery' && items.length > 0 ? 40 : 0;
  const total = subtotal + gst + deliveryFee;

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (items.length === 0) return;

    if (!customerName.trim() || !customerPhone.trim()) {
      setError('Please enter your name and phone number.');
      return;
    }
    if (orderType === 'Home Delivery' && !deliveryAddress.trim()) {
      setError('Please enter a delivery address.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createOrder({
        order_type: orderType,
        customer_name: customerName.trim(),
        customer_phone: customerPhone.trim(),
        delivery_address: orderType === 'Home Delivery' ? deliveryAddress.trim() : '',
        pickup_time: orderType === 'Takeaway' ? pickupTime : '',
        table_number: orderType === 'Dine-In' ? tableNumber : '',
        room_number: orderType === 'Room Service' ? roomNumber : '',
        items: items.map((i) => ({
          menu_item_id: i.menu_item_id,
          name: i.name,
          price: i.price,
          qty: i.qty,
          is_veg: i.is_veg,
        })),
        notes: notes.trim(),
      });
      setConfirmedOrder(created);
      onClearCart();
      onOrderSuccess?.(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to place order');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setConfirmedOrder(null);
    setError('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]">
      <div className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#131E3A] text-white">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#131E3A]">
                {confirmedOrder ? 'Order Confirmed' : 'Your Culinary Cart'}
              </h3>
              <p className="text-xs text-slate-500">
                {confirmedOrder
                  ? 'Sent directly to our kitchen'
                  : `${items.reduce((s, i) => s + i.qty, 0)} item(s) selected`}
              </p>
            </div>
          </div>
          <button
            onClick={resetAndClose}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {confirmedOrder ? (
            <div className="space-y-4 py-4 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <div>
                <span className="inline-block rounded-full bg-[#FCF8EC] px-3 py-1 text-xs font-semibold text-[#9C7A26] border border-[#E8CF8E]">
                  {confirmedOrder.order_code}
                </span>
                <h4 className="mt-2 font-serif text-xl font-semibold text-[#131E3A]">
                  Thank you, {confirmedOrder.customer_name}!
                </h4>
                <p className="mt-1 text-sm text-slate-600">
                  Your {confirmedOrder.order_type} order ({confirmedOrder.source_label}) is now{' '}
                  <span className="font-semibold text-[#DF6A38]">{confirmedOrder.status}</span>.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Items</span>
                  <span className="font-medium text-slate-800 text-right max-w-[220px]">
                    {confirmedOrder.items_summary}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Paid / Payable</span>
                  <span className="font-semibold text-[#131E3A]">
                    ₹{confirmedOrder.total_amount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Track live kitchen progress anytime in <strong>My Bookings</strong> using your phone or code{' '}
                <strong>{confirmedOrder.order_code}</strong>.
              </p>
              <button
                onClick={resetAndClose}
                className="w-full rounded-lg bg-[#131E3A] py-2.5 text-sm font-semibold text-white transition hover:bg-[#1D2D54]"
              >
                Continue Exploring
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-16 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <ShoppingBag className="h-7 w-7" />
              </div>
              <h4 className="mt-4 font-serif text-lg font-semibold text-[#131E3A]">Your cart is empty</h4>
              <p className="mt-1 max-w-xs text-sm text-slate-500">
                Browse our chef specials, biryanis, and royal thalis to add dishes to your order.
              </p>
              <button
                onClick={resetAndClose}
                className="mt-5 rounded-lg bg-[#DF6A38] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#C8592A]"
              >
                Browse Menu
              </button>
            </div>
          ) : (
            <form id="cart-checkout-form" onSubmit={handleCheckout} className="space-y-5">
              {/* Order Mode Selector */}
              <div>
                <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Select Service Mode
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {ORDER_MODES.map((m) => {
                    const active = orderType === m.type;
                    return (
                      <button
                        key={m.type}
                        type="button"
                        onClick={() => onChangeOrderType(m.type)}
                        className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                          active
                            ? 'border-[#DF6A38] bg-[#DF6A38]/10 text-[#DF6A38]'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {m.icon}
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Cart Items */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Selected Dishes
                  </span>
                  <button
                    type="button"
                    onClick={onClearCart}
                    className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Clear
                  </button>
                </div>

                {items.map((item) => (
                  <div
                    key={item.menu_item_id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 p-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="h-12 w-12 rounded-lg object-cover"
                      />
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-sm border ${
                              item.is_veg ? 'border-emerald-600' : 'border-rose-600'
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                item.is_veg ? 'bg-emerald-600' : 'bg-rose-600'
                              }`}
                            />
                          </span>
                          <span className="text-sm font-semibold text-slate-800">{item.name}</span>
                        </div>
                        <p className="text-xs font-medium text-slate-500">
                          ₹{item.price} × {item.qty} = ₹{(item.price * item.qty).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.menu_item_id, -1)}
                        className="rounded p-0.5 text-slate-600 hover:bg-white"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-[18px] text-center text-xs font-bold text-[#131E3A]">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.menu_item_id, 1)}
                        className="rounded p-0.5 text-slate-600 hover:bg-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Dynamic Mode Fields */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Guest Name *</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Phone Number *</label>
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="+91 98300..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                    />
                  </div>
                </div>

                {orderType === 'Dine-In' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Select Table Number</label>
                    <select
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                    >
                      {Array.from({ length: 14 }, (_, idx) => `Table ${idx + 1}`).map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {orderType === 'Room Service' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Room Number *</label>
                    <input
                      type="text"
                      required
                      value={roomNumber}
                      onChange={(e) => setRoomNumber(e.target.value)}
                      placeholder="e.g. 202"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                    />
                  </div>
                )}

                {orderType === 'Home Delivery' && (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-600">Delivery Address *</label>
                    <textarea
                      required
                      rows={2}
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="House / Flat No., Street, Landmark..."
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                    />
                  </div>
                )}

                {orderType === 'Takeaway' && (
                  <div>
                    <label className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-600">
                      <Clock className="h-3.5 w-3.5" /> Preferred Pickup Time
                    </label>
                    <select
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                    >
                      <option value="In 20 mins">Ready in 20 mins</option>
                      <option value="In 30 mins">Ready in 30 mins</option>
                      <option value="01:30 PM">01:30 PM</option>
                      <option value="08:00 PM">08:00 PM</option>
                      <option value="09:00 PM">09:00 PM</option>
                    </select>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">Chef / Delivery Notes</label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Spice level, allergies, cutlery..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#131E3A]"
                  />
                </div>
              </div>

              {/* Summary */}
              <div className="space-y-1.5 rounded-xl border border-slate-200 p-3.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>GST (5%)</span>
                  <span>₹{gst.toLocaleString('en-IN')}</span>
                </div>
                {deliveryFee > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Home Delivery Fee</span>
                    <span>₹{deliveryFee}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-[#131E3A]">
                  <span>Total Payable</span>
                  <span>₹{total.toLocaleString('en-IN')}</span>
                </div>
              </div>

              {error && (
                <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 border border-rose-200">
                  {error}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Footer */}
        {!confirmedOrder && items.length > 0 && (
          <div className="border-t border-slate-200 bg-white p-4">
            <button
              type="submit"
              form="cart-checkout-form"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#DF6A38] py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#C8592A] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Placing Order...
                </>
              ) : (
                <>Place {orderType} Order • ₹{total.toLocaleString('en-IN')}</>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
