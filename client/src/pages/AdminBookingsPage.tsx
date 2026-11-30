import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, ApiResponse } from '../lib/api';
import { BookingItem, BookingStatus } from '../types/listing.types';
import { formatDisplayPrice } from '../utils/formatters';
import { siteName } from '../config/brand';
import {
  ShieldCheck,
  ArrowLeft,
  Search,
  BookmarkCheck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Loader2,
  X,
  RotateCcw,
} from 'lucide-react';

export const AdminBookingsPage: React.FC = () => {
  useEffect(() => {
    document.title = `Manage Bookings | ${siteName}`;
  }, []);

  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [bookingToCancel, setBookingToCancel] = useState<BookingItem | null>(null);
  const [cancelReason, setCancelReason] = useState<string>('');
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // 1. Fetch Admin Bookings
  const {
    data: bookingsData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['admin-bookings', statusFilter, searchQuery, page],
    queryFn: () => {
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      params.set('page', String(page));
      params.set('limit', '20');

      return apiClient.get<
        ApiResponse<{
          bookings: BookingItem[];
          pagination: { total: number; page: number; limit: number; totalPages: number };
        }>
      >(`/admin/bookings?${params.toString()}`);
    },
  });

  const bookings = bookingsData?.data?.bookings || [];
  const pagination = bookingsData?.data?.pagination;

  // 2. Admin Cancellation Override Mutation
  const cancelMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      return apiClient.patch<ApiResponse<{ booking: BookingItem }>>(`/bookings/${id}/cancel`, {
        reason: reason.trim() || 'Cancelled by administrator override',
      });
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-bookings'] });
      setBookingToCancel(null);
      setCancelReason('');
      setActionSuccess(res.message || 'Booking reservation cancelled by admin override.');
      setActionError(null);
      setTimeout(() => setActionSuccess(null), 5000);
    },
    onError: (err: any) => {
      setActionError(err.response?.data?.message || 'Failed to cancel booking.');
    },
  });

  const renderStatusBadge = (status: BookingStatus) => {
    switch (status) {
      case 'PENDING_OWNER':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 border border-amber-200">
            <Clock className="h-3 w-3" />
            <span>Pending Owner</span>
          </span>
        );
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="h-3 w-3" />
            <span>Confirmed</span>
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700 border border-rose-200">
            <XCircle className="h-3 w-3" />
            <span>Rejected</span>
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 border border-slate-200">
            <X className="h-3 w-3" />
            <span>Cancelled</span>
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-800 border border-indigo-200">
            <ShieldCheck className="h-3 w-3" />
            <span>Completed</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="flex-1 bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Navigation & Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Link
                to="/admin/dashboard"
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Admin Dashboard</span>
              </Link>
              <span className="text-slate-300">/</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold text-rose-700 border border-rose-200">
                <ShieldCheck className="h-3 w-3" />
                <span>Superadmin Control</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              System Bookings Management
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              Platform-wide property reservation oversight, dispute arbitration, and administrative cancellation.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold shadow-sm transition"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Refresh</span>
            </button>
          </div>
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

        {/* Filters and Search Bar */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          {/* Status Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            {[
              { id: 'ALL', label: 'All Bookings' },
              { id: 'PENDING_OWNER', label: 'Pending' },
              { id: 'CONFIRMED', label: 'Confirmed' },
              { id: 'COMPLETED', label: 'Completed' },
              { id: 'REJECTED', label: 'Rejected' },
              { id: 'CANCELLED', label: 'Cancelled' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.id);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl font-semibold transition shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search box */}
          <div className="relative sm:w-72">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search code, seeker, listing..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="w-full pl-9 pr-3 py-1.5 rounded-xl text-xs border border-slate-200 focus:outline-none focus:border-slate-800 bg-white"
            />
          </div>
        </div>

        {/* Loading State */}
        {isLoading && (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
            <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-2" />
            <p className="text-xs font-semibold text-slate-600">Querying platform reservations...</p>
          </div>
        )}

        {/* Error State */}
        {!isLoading && isError && (
          <div className="p-8 text-center bg-white rounded-3xl border border-rose-200 text-rose-700">
            <AlertTriangle className="mx-auto h-8 w-8 mb-2" />
            <p className="text-sm font-bold">Failed to load bookings</p>
            <p className="text-xs text-rose-600 mt-1">
              {error instanceof Error ? error.message : 'Please check connection.'}
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="mt-3 px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && !isError && bookings.length === 0 && (
          <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
            <BookmarkCheck className="mx-auto h-12 w-12 text-slate-300 mb-3" />
            <h3 className="text-base font-bold text-slate-900">No Reservations Found</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
              No property bookings match the current filter criteria.
            </p>
          </div>
        )}

        {/* Table / Cards View */}
        {!isLoading && !isError && bookings.length > 0 && (
          <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
                    <th className="py-3 px-4">Booking Code</th>
                    <th className="py-3 px-4">Property Listing</th>
                    <th className="py-3 px-4">Seeker (Applicant)</th>
                    <th className="py-3 px-4">Owner</th>
                    <th className="py-3 px-4">Token Amount</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => {
                    const isCancelable = b.status === 'PENDING_OWNER' || b.status === 'CONFIRMED';

                    return (
                      <tr key={b.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 font-mono font-bold text-slate-800">
                          {b.bookingCode}
                          <span className="block text-[10px] font-sans font-normal text-slate-400">
                            {new Date(b.createdAt).toLocaleDateString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                            })}
                          </span>
                        </td>

                        <td className="py-3 px-4 max-w-xs">
                          {b.listing ? (
                            <Link
                              to={`/property/${b.listing.id}`}
                              className="font-bold text-slate-900 hover:text-emerald-600 transition truncate block"
                            >
                              {b.listing.title}
                            </Link>
                          ) : (
                            <span className="text-slate-500">Deleted listing</span>
                          )}
                          {b.listing && (
                            <span className="text-[11px] text-slate-500 block">
                              {b.listing.locality}, {b.listing.city} • {formatDisplayPrice(b.listing.price, b.listing.listingType)}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-800 block">
                            {b.seeker?.name || 'Applicant'}
                          </span>
                          <span className="text-[11px] text-slate-500 block truncate">
                            {b.seeker?.email}
                          </span>
                          {b.seeker?.phone && (
                            <span className="text-[11px] text-slate-400 block">
                              {b.seeker.phone}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-800 block">
                            {b.owner?.name || 'Owner'}
                          </span>
                          <span className="text-[11px] text-slate-500 block truncate">
                            {b.owner?.email}
                          </span>
                        </td>

                        <td className="py-3 px-4 font-extrabold text-emerald-700">
                          ₹{b.amount.toLocaleString('en-IN')}
                          <span className="block text-[10px] font-semibold text-slate-400 uppercase">
                            {b.bookingType === 'SALE_TOKEN' ? 'Sale Token' : 'Rental Lease'}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          {renderStatusBadge(b.status)}
                          {b.cancelReason && (
                            <span
                              className="block text-[10px] text-slate-400 truncate max-w-[140px] mt-0.5"
                              title={b.cancelReason}
                            >
                              Note: {b.cancelReason}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right">
                          {isCancelable ? (
                            <button
                              type="button"
                              onClick={() => {
                                setBookingToCancel(b);
                                setCancelReason('');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition"
                            >
                              <span>Admin Cancel</span>
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">No action</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {pagination && pagination.totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-t border-slate-200 text-xs">
                <span className="text-slate-500">
                  Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= pagination.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Admin Cancellation Modal */}
      {bookingToCancel && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
                <AlertTriangle className="h-4 w-4" />
                <span>Admin Cancellation Override</span>
              </div>
              <button
                type="button"
                onClick={() => setBookingToCancel(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              You are about to administratively cancel reservation <strong className="text-slate-800">{bookingToCancel.bookingCode}</strong>.
              This will release the property back to <strong className="text-emerald-700">Available</strong> status and refund the seeker.
            </p>

            <div>
              <label htmlFor="adminCancelReason" className="block text-xs font-bold text-slate-700 mb-1">
                Administrative Override Reason (Logged in Audit Trail)
              </label>
              <textarea
                id="adminCancelReason"
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Terms violation, seeker reported dispute, owner non-responsive..."
                className="w-full text-xs rounded-xl border border-slate-300 p-2.5 focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBookingToCancel(null)}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Dismiss
              </button>
              <button
                type="button"
                disabled={cancelMutation.isPending || !cancelReason.trim()}
                onClick={() =>
                  cancelMutation.mutate({
                    id: bookingToCancel.id,
                    reason: cancelReason,
                  })
                }
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow transition flex items-center justify-center gap-1 disabled:opacity-50"
              >
                {cancelMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <span>Confirm Override</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
