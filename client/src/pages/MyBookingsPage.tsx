import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, ApiResponse } from '../lib/api';
import { BookingItem, BookingStatus } from '../types/listing.types';
import { formatDisplayPrice } from '../utils/formatters';
import { siteName } from '../config/brand';
import {
  BookmarkCheck,
  Building2,
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  ArrowRight,
  ShieldCheck,
  X,
  User,
  Phone,
  Mail,
  MapPin,
  Lock,
} from 'lucide-react';

export const MyBookingsPage: React.FC = () => {
  useEffect(() => {
    document.title = `My Bookings | ${siteName}`;
  }, []);

  const queryClient = useQueryClient();
  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // 1. Fetch user's bookings
  const {
    data: bookingsData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['my-bookings'],
    queryFn: () => apiClient.get<ApiResponse<{ bookings: BookingItem[] }>>('/bookings/mine'),
  });

  const bookings = bookingsData?.data?.bookings || [];

  // 2. Cancellation Mutation
  const cancelMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      return apiClient.patch<ApiResponse<{ booking: BookingItem }>>(`/bookings/${id}/cancel`, {
        reason: reason.trim() || 'Cancelled by seeker',
      });
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['my-bookings'] });
      setBookingToCancel(null);
      setCancelReason('');
      setActionSuccess(res.message || 'Booking reservation successfully cancelled. Property released.');
      setActionError(null);
      setTimeout(() => setActionSuccess(null), 5000);
    },
    onError: (err: any) => {
      setActionError(err.response?.data?.message || 'Failed to cancel booking.');
    },
  });

  const handleConfirmCancel = () => {
    if (!bookingToCancel) return;
    cancelMutation.mutate({
      id: bookingToCancel.id,
      reason: cancelReason,
    });
  };

  const renderStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'PENDING_OWNER':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200">
            <Clock className="h-3.5 w-3.5" />
            <span>Pending Owner Confirmation</span>
          </span>
        );
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Confirmed by Owner</span>
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 border border-rose-200">
            <XCircle className="h-3.5 w-3.5" />
            <span>Rejected by Owner</span>
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700 border border-slate-200">
            <X className="h-3.5 w-3.5" />
            <span>Cancelled</span>
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800 border border-indigo-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Deal Completed</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="flex-1 bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200 mb-2">
              <BookmarkCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>Seeker Reservations</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              My Property Bookings
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              Track your reservation tokens, owner responses, and move-in schedules.
            </p>
          </div>

          <Link
            to="/search"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition"
          >
            <span>Explore Properties</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Action feedback banners */}
        {actionSuccess && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs sm:text-sm font-semibold text-emerald-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{actionSuccess}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionSuccess(null)}
              className="text-emerald-700 hover:text-emerald-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {actionError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs sm:text-sm font-semibold text-rose-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-rose-600" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-rose-700 hover:text-rose-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-2" />
            <p className="text-xs font-semibold text-slate-600">Loading your reservations...</p>
          </div>
        )}

        {/* Error State */}
        {isError && (
          <div className="p-8 text-center bg-white rounded-3xl border border-rose-200 text-rose-700">
            <AlertTriangle className="mx-auto h-8 w-8 mb-2" />
            <p className="text-sm font-bold">Failed to load your reservations</p>
            <p className="text-xs text-rose-600 mt-1">{(error as any)?.message || 'Please try again later'}</p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && bookings.length === 0 && (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
            <Building2 className="mx-auto h-12 w-12 text-slate-300 mb-3" />
            <h3 className="text-base font-bold text-slate-900">No Reservations Placed Yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-6">
              When you reserve a property or pay a token deposit on {siteName}, your bookings and verification codes will appear here.
            </p>
            <Link
              to="/search"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition"
            >
              <span>Discover Available Homes</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {/* Bookings List */}
        {!isLoading && !isError && bookings.length > 0 && (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const listing = booking.listing;
              const isSale = booking.bookingType === 'SALE_TOKEN';
              const canCancel = booking.status === 'PENDING_OWNER' || booking.status === 'CONFIRMED';

              return (
                <div
                  key={booking.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    {/* Left: Listing thumbnail & details */}
                    <div className="flex items-start gap-4 flex-1">
                      {listing?.images && listing.images.length > 0 ? (
                        <img
                          src={listing.images[0].imageUrl}
                          alt={listing.title}
                          className="h-20 w-24 sm:h-24 sm:w-28 rounded-xl object-cover shrink-0 border border-slate-100"
                        />
                      ) : (
                        <div className="h-20 w-24 sm:h-24 sm:w-28 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 border border-slate-200">
                          <Building2 className="h-8 w-8 text-slate-300" />
                        </div>
                      )}

                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          {renderStatusBadge(booking.status)}
                          <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                            {booking.bookingCode}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">
                            {isSale ? 'Sale Token' : 'Rental Lease'}
                          </span>
                        </div>

                        {listing ? (
                          <Link
                            to={`/property/${listing.id}`}
                            className="block text-base font-bold text-slate-900 hover:text-emerald-600 transition truncate"
                          >
                            {listing.title}
                          </Link>
                        ) : (
                          <span className="text-base font-bold text-slate-900">Property Listing</span>
                        )}

                        {listing && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">
                              {listing.locality}, {listing.city}
                            </span>
                            <span className="text-slate-300">•</span>
                            <span className="font-semibold text-slate-700">
                              {formatDisplayPrice(listing.price, listing.listingType)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Right: Payment Token & Status */}
                    <div className="text-left md:text-right shrink-0 border-t md:border-t-0 pt-3 md:pt-0">
                      <div className="text-xs text-slate-500 font-medium">Reservation Token</div>
                      <div className="text-xl font-black text-emerald-700">
                        ₹{booking.amount.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Payment: <span className="font-semibold text-emerald-600">{booking.paymentStatus}</span>
                      </div>
                    </div>
                  </div>

                  {/* Booking Specific Info Grid */}
                  <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                      <span className="text-slate-500 block mb-0.5 flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <span>Booked On</span>
                      </span>
                      <span className="font-bold text-slate-800">
                        {new Date(booking.createdAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>

                    {booking.moveInDate ? (
                      <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                        <span className="text-slate-500 block mb-0.5 flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-teal-500" />
                          <span>Move-In Date</span>
                        </span>
                        <span className="font-bold text-slate-800">
                          {new Date(booking.moveInDate).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                        <span className="text-slate-500 block mb-0.5 flex items-center gap-1">
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                          <span>Listing Type</span>
                        </span>
                        <span className="font-bold text-slate-800">Outright Purchase</span>
                      </div>
                    )}

                    {booking.leaseMonths ? (
                      <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                        <span className="text-slate-500 block mb-0.5 flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-indigo-500" />
                          <span>Lease Agreement</span>
                        </span>
                        <span className="font-bold text-slate-800">{booking.leaseMonths} Months</span>
                      </div>
                    ) : (
                      <div className="rounded-xl bg-slate-50 p-2.5 border border-slate-100">
                        <span className="text-slate-500 block mb-0.5 flex items-center gap-1">
                          <Lock className="h-3.5 w-3.5 text-emerald-500" />
                          <span>Property Status</span>
                        </span>
                        <span className="font-bold text-emerald-700">Reserved For You</span>
                      </div>
                    )}
                  </div>

                  {/* Owner Contact (when confirmed) or Cancellation Reason */}
                  {booking.owner && (booking.status === 'CONFIRMED' || booking.status === 'PENDING_OWNER') && (
                    <div className="mt-3 p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-emerald-900 font-semibold">
                        <User className="h-4 w-4 text-emerald-600" />
                        <span>Owner: {booking.owner.name}</span>
                      </div>
                      <div className="flex items-center gap-4 text-slate-600">
                        {booking.owner.phone && (
                          <a
                            href={`tel:${booking.owner.phone}`}
                            className="inline-flex items-center gap-1 hover:text-emerald-700 font-medium"
                          >
                            <Phone className="h-3.5 w-3.5 text-emerald-600" />
                            <span>{booking.owner.phone}</span>
                          </a>
                        )}
                        <a
                          href={`mailto:${booking.owner.email}`}
                          className="inline-flex items-center gap-1 hover:text-emerald-700 font-medium"
                        >
                          <Mail className="h-3.5 w-3.5 text-emerald-600" />
                          <span>{booking.owner.email}</span>
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Rejection / Cancellation note */}
                  {booking.cancelReason && (
                    <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700">
                      <span className="font-bold text-slate-800">Reason / Note: </span>
                      <span>{booking.cancelReason}</span>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                    {listing ? (
                      <Link
                        to={`/property/${listing.id}`}
                        className="text-xs font-bold text-emerald-600 hover:underline inline-flex items-center gap-1"
                      >
                        <span>View Property Details</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    ) : (
                      <div />
                    )}

                    {canCancel && (
                      <button
                        type="button"
                        onClick={() => {
                          setBookingToCancel(booking);
                          setCancelReason('');
                        }}
                        className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-1.5 rounded-xl transition"
                      >
                        Cancel Reservation
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Cancellation Confirmation Modal */}
      {bookingToCancel && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
                <AlertTriangle className="h-4 w-4" />
                <span>Cancel Property Reservation</span>
              </div>
              <button
                type="button"
                onClick={() => setBookingToCancel(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 mt-3 leading-relaxed">
              Are you sure you want to cancel booking <strong className="text-slate-800">{bookingToCancel.bookingCode}</strong>?
              This will release the property back to <strong className="text-emerald-700">Available</strong> status and initiate a token refund.
            </p>

            <div className="mt-4">
              <label htmlFor="cancelReasonInput" className="block text-xs font-bold text-slate-700 mb-1">
                Reason for Cancellation (Optional)
              </label>
              <textarea
                id="cancelReasonInput"
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Changed relocation plans, found alternative..."
                className="w-full text-xs rounded-xl border border-slate-300 p-2.5 focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setBookingToCancel(null)}
                disabled={cancelMutation.isPending}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={cancelMutation.isPending}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm transition disabled:opacity-50"
              >
                {cancelMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Confirm Cancellation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
