import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PropertyListing, BookingType } from '../types/listing.types';
import { apiClient, ApiResponse } from '../lib/api';
import { formatDisplayPrice } from '../utils/formatters';
import {
  X,
  Calendar,
  Clock,
  ShieldCheck,
  CreditCard,
  Building,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Lock,
  ArrowRight,
} from 'lucide-react';

interface BookingModalProps {
  listing: PropertyListing;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  listing,
  isOpen,
  onClose,
  onSuccess,
}) => {
  const navigate = useNavigate();
  const isSale = listing.listingType === 'SALE';
  const bookingType: BookingType = isSale ? 'SALE_TOKEN' : 'RENT_RESERVATION';

  // Calculate default token amount
  const listingPriceNum = Number(listing.price);
  const calculatedTokenAmount =
    listing.requiredBookingAmount ||
    (isSale
      ? (listing.bookingAmount ? Number(listing.bookingAmount) : Math.max(1000, Math.round(listingPriceNum * 0.01)))
      : Math.round(listingPriceNum));

  // Form states
  const [step, setStep] = useState<'DETAILS' | 'PAYMENT' | 'SUCCESS'>('DETAILS');
  const [moveInDate, setMoveInDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0]!;
  });
  const [leaseMonths, setLeaseMonths] = useState<number>(11);
  const [paymentMethod, setPaymentMethod] = useState<'CARD' | 'UPI' | 'NETBANKING'>('UPI');
  const [mockUpiId, setMockUpiId] = useState('seeker@okhdfcbank');
  const [mockCardNumber, setMockCardNumber] = useState('4111 2222 3333 4444');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<{
    id: string;
    bookingCode: string;
    amount: number;
    status: string;
  } | null>(null);

  if (!isOpen) return null;

  // Min selectable move-in date is today
  const todayStr = new Date().toISOString().split('T')[0];

  const handleProceedToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!isSale) {
      if (!moveInDate) {
        setErrorMessage('Please select a preferred move-in date');
        return;
      }
      const selected = new Date(moveInDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (selected < today) {
        setErrorMessage('Move-in date cannot be in the past');
        return;
      }
    }

    setStep('PAYMENT');
  };

  const handleConfirmAndPay = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const payload: Record<string, unknown> = {
        listingId: listing.id,
        bookingType,
        amount: calculatedTokenAmount,
      };

      if (!isSale) {
        payload.moveInDate = new Date(moveInDate).toISOString();
        payload.leaseMonths = leaseMonths;
      }

      const res = await apiClient.post<ApiResponse<{ booking: any }>>('/bookings', payload);

      if (res.data?.booking) {
        setConfirmedBooking(res.data.booking);
        setStep('SUCCESS');
        onSuccess?.();
      }
    } catch (err: any) {
      console.error('Booking submission failed:', err);
      if (err.status === 409 || err.message?.includes('already booked')) {
        setErrorMessage(
          'This property has already been booked by another user. It is no longer available.'
        );
      } else {
        setErrorMessage(
          err.message || 'Unable to complete property reservation. Please try again.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/60">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {step === 'SUCCESS'
                  ? 'Booking Confirmed!'
                  : isSale
                  ? 'Token Reservation (Sale)'
                  : 'Reserve Rental Property'}
              </h2>
              <p className="text-xs text-slate-500 truncate max-w-xs">{listing.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6">
          {errorMessage && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 flex items-start gap-2 animate-in fade-in">
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* STEP 1: BOOKING DETAILS */}
          {step === 'DETAILS' && (
            <form onSubmit={handleProceedToPayment} className="space-y-5">
              {/* Property Snapshot */}
              <div className="rounded-2xl bg-slate-50 p-3.5 border border-slate-100 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                    Property Total Price
                  </span>
                  <span className="text-lg font-extrabold text-slate-900">
                    {formatDisplayPrice(listing.price, listing.listingType)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">
                    {isSale ? 'Token Required (1%)' : 'Reservation Deposit'}
                  </span>
                  <span className="text-lg font-extrabold text-emerald-700">
                    ₹{calculatedTokenAmount.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {/* RENTAL LEASE OPTIONS */}
              {!isSale && (
                <div className="space-y-4 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-emerald-600" />
                      <span>Preferred Move-In Date *</span>
                    </label>
                    <input
                      type="date"
                      min={todayStr}
                      value={moveInDate}
                      onChange={(e) => setMoveInDate(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Choose when you plan to take possession and start tenancy.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-800 mb-1 flex items-center gap-1.5">
                      <Clock className="h-4 w-4 text-teal-600" />
                      <span>Lease Duration *</span>
                    </label>
                    <div className="grid grid-cols-4 gap-2">
                      {[3, 6, 11, 12].map((months) => (
                        <button
                          key={months}
                          type="button"
                          onClick={() => setLeaseMonths(months)}
                          className={`py-2 text-xs font-bold rounded-xl border transition ${
                            leaseMonths === months
                              ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-sm'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {months} Mo
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* SALE TOKEN INFO */}
              {isSale && (
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 text-xs text-slate-600 space-y-2">
                  <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>Purchase Token Guarantee</span>
                  </div>
                  <p className="leading-relaxed">
                    By submitting this booking token of{' '}
                    <strong>₹{calculatedTokenAmount.toLocaleString('en-IN')}</strong>, the property
                    will be immediately reserved in your name and locked from other buyers while
                    the seller reviews your request.
                  </p>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition inline-flex items-center gap-1.5"
                >
                  <span>Proceed to Payment</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>
          )}

          {/* STEP 2: MOCK PAYMENT GATEWAY */}
          {step === 'PAYMENT' && (
            <div className="space-y-5">
              <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100">
                <div className="flex items-center justify-between text-xs text-slate-600 mb-1">
                  <span>Amount to Authorize:</span>
                  <span className="font-bold text-slate-900 text-sm">
                    ₹{calculatedTokenAmount.toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Payment Gateway Mode:</span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                    DEMO SIMULATOR
                  </span>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-2">
                  Select Mock Payment Method
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('UPI')}
                    className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                      paymentMethod === 'UPI'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Building className="h-4 w-4 text-emerald-600" />
                    <span>UPI / QR</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('CARD')}
                    className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                      paymentMethod === 'CARD'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <CreditCard className="h-4 w-4 text-indigo-600" />
                    <span>Card</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('NETBANKING')}
                    className={`p-3 rounded-xl border text-xs font-bold flex flex-col items-center gap-1.5 transition ${
                      paymentMethod === 'NETBANKING'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-800 shadow-sm'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Building className="h-4 w-4 text-teal-600" />
                    <span>Net Banking</span>
                  </button>
                </div>
              </div>

              {/* Mock Input Field */}
              {paymentMethod === 'UPI' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Virtual Payment Address (VPA)
                  </label>
                  <input
                    type="text"
                    value={mockUpiId}
                    onChange={(e) => setMockUpiId(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Demo UPI handle pre-filled for simulator authorization.
                  </p>
                </div>
              )}

              {paymentMethod === 'CARD' && (
                <div className="space-y-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mock Card Number
                    </label>
                    <input
                      type="text"
                      value={mockCardNumber}
                      onChange={(e) => setMockCardNumber(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs font-mono rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <input
                      type="text"
                      defaultValue="12/28"
                      className="px-3.5 py-2 rounded-xl border border-slate-200 font-mono"
                    />
                    <input
                      type="password"
                      defaultValue="888"
                      className="px-3.5 py-2 rounded-xl border border-slate-200 font-mono"
                    />
                  </div>
                </div>
              )}

              {paymentMethod === 'NETBANKING' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Test Bank
                  </label>
                  <select className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 text-slate-800">
                    <option>HDFC Bank Demo Simulator</option>
                    <option>State Bank of India (SBI)</option>
                    <option>ICICI Bank Demo</option>
                  </select>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <button
                  type="button"
                  onClick={() => setStep('DETAILS')}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
                >
                  &larr; Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirmAndPay}
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition inline-flex items-center gap-2"
                >
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Authorize & Pay ₹{calculatedTokenAmount.toLocaleString('en-IN')}</span>
                </button>
              </div>
            </div>
          )}

          {/* STEP 3: SUCCESS CONFIRMATION */}
          {step === 'SUCCESS' && confirmedBooking && (
            <div className="text-center py-4 space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                <CheckCircle2 className="h-8 w-8" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900">Property Successfully Reserved!</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  Your reservation request has been submitted. The owner has been notified via email
                  to review and confirm your booking.
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 max-w-xs mx-auto">
                <span className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider block">
                  Booking Reference Code
                </span>
                <span className="text-base font-mono font-extrabold text-emerald-950 mt-0.5 block">
                  {confirmedBooking.bookingCode}
                </span>
                <div className="mt-2 pt-2 border-t border-emerald-200/60 flex items-center justify-between text-xs text-emerald-800">
                  <span>Status:</span>
                  <span className="font-bold">Pending Owner Confirmation</span>
                </div>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate('/my-bookings');
                  }}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition"
                >
                  View My Bookings &rarr;
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
