import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, ApiResponse } from '../lib/api';
import { PropertyListing, ListingStatus, BookingItem } from '../types/listing.types';
import { formatDisplayPrice, formatPropertyType } from '../utils/formatters';
import { siteName } from '../config/brand';
import {
  PlusCircle,
  Building2,
  MapPin,
  Calendar,
  Eye,
  Edit2,
  Trash2,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Loader2,
  ExternalLink,
  Check,
  X,
  AlertCircle,
  Tag,
  Clock,
  CheckCircle2,
  XCircle,
  BookmarkCheck,
  User,
  Phone,
  Mail,
  ShieldCheck,
} from 'lucide-react';

export const MyListingsPage: React.FC = () => {
  useEffect(() => {
    document.title = `My Listings | ${siteName}`;
  }, []);

  const location = useLocation();
  const queryClient = useQueryClient();
  const searchParams = new URLSearchParams(location.search);

  const [mainTab, setMainTab] = useState<'listings' | 'bookings'>(
    searchParams.get('tab') === 'bookings' ? 'bookings' : 'listings'
  );
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [listingToDelete, setListingToDelete] = useState<PropertyListing | null>(null);
  const [listingToComplete, setListingToComplete] = useState<PropertyListing | null>(null);

  // Booking action states
  const [bookingToReject, setBookingToReject] = useState<BookingItem | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [bookingToComplete, setBookingToComplete] = useState<BookingItem | null>(null);

  const [actionMessage, setActionMessage] = useState<string | null>(
    (location.state as { successMessage?: string })?.successMessage || null
  );

  // 1. Fetch authenticated owner's listings
  const {
    data: listingsData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['my-listings', statusFilter],
    queryFn: () => {
      const queryParam = statusFilter !== 'ALL' ? `?status=${statusFilter}` : '';
      return apiClient.get<ApiResponse<{ listings: PropertyListing[] }>>(
        `/listings/my/listings${queryParam}`
      );
    },
  });

  const listings = listingsData?.data?.listings || [];

  // 1.1 Fetch authenticated owner's received bookings
  const {
    data: bookingsData,
    isLoading: isBookingsLoading,
    isError: isBookingsError,
    refetch: refetchBookings,
  } = useQuery({
    queryKey: ['received-bookings'],
    queryFn: () => apiClient.get<ApiResponse<{ bookings: BookingItem[] }>>('/bookings/received'),
  });

  const receivedBookings = bookingsData?.data?.bookings || [];
  const pendingBookingsCount = receivedBookings.filter((b) => b.status === 'PENDING_OWNER').length;

  // Booking Mutations
  const confirmBookingMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiClient.patch<ApiResponse<{ booking: BookingItem }>>(`/bookings/${id}/confirm`);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['received-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      setActionMessage(res.message || 'Booking reservation confirmed successfully!');
      setTimeout(() => setActionMessage(null), 5000);
    },
  });

  const rejectBookingMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      return apiClient.patch<ApiResponse<{ booking: BookingItem }>>(`/bookings/${id}/reject`, {
        reason: reason.trim() || 'Rejected by owner',
      });
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['received-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      setBookingToReject(null);
      setRejectReason('');
      setActionMessage(res.message || 'Booking reservation rejected and property released.');
      setTimeout(() => setActionMessage(null), 5000);
    },
  });

  const completeBookingMutation = useMutation({
    mutationFn: async (id: string) => {
      return apiClient.patch<ApiResponse<{ booking: BookingItem }>>(`/bookings/${id}/complete`);
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['received-bookings'] });
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      setBookingToComplete(null);
      setActionMessage(res.message || 'Booking completed! Listing marked Sold / Rented.');
      setTimeout(() => setActionMessage(null), 5000);
    },
  });

  // 2. Mark Sold/Rented Mutation
  const completeMutation = useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      return apiClient.patch(`/listings/${id}/status`, {
        status: 'SOLD_OR_RENTED',
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      setListingToComplete(null);
      setActionMessage('Listing status updated to Sold / Rented.');
      setTimeout(() => setActionMessage(null), 5000);
    },
  });

  // 3. Delete Listing Mutation
  const deleteMutation = useMutation({
    mutationFn: async ({ id }: { id: string }) => {
      return apiClient.delete(`/listings/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['my-listings'] });
      setListingToDelete(null);
      setActionMessage('Property listing has been deleted.');
      setTimeout(() => setActionMessage(null), 5000);
    },
  });

  // Status Badge Component
  const renderStatusBadge = (status: ListingStatus, listingType: 'SALE' | 'RENT') => {
    switch (status) {
      case 'APPROVED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="h-3 w-3" />
            <span>Approved & Live</span>
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 border border-amber-200">
            <Clock className="h-3 w-3 animate-spin-slow" />
            <span>Under Review (Pending)</span>
          </span>
        );
      case 'REJECTED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700 border border-rose-200">
            <XCircle className="h-3 w-3" />
            <span>Rejected</span>
          </span>
        );
      case 'SOLD_OR_RENTED':
      case 'SOLD':
      case 'RENTED':
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 border border-indigo-200">
            <Tag className="h-3 w-3" />
            <span>{listingType === 'SALE' ? 'Marked Sold' : 'Marked Rented'}</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            <span>{status}</span>
          </span>
        );
    }
  };

  return (
    <div className="flex-1 bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              My Property Listings
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              Manage your submitted properties, track moderation status, and update listings.
            </p>
          </div>

          <Link
            to="/owner/listings/create"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition"
          >
            <PlusCircle className="h-4 w-4" />
            <span>List New Property</span>
          </Link>
        </div>

        {/* Action / Success Banner */}
        {actionMessage && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-semibold text-emerald-800 shadow-sm flex items-center justify-between animate-in fade-in slide-in-from-top-1">
            <span className="flex items-center gap-2">
              <Check className="h-4 w-4 text-emerald-600" />
              <span>{actionMessage}</span>
            </span>
            <button
              type="button"
              onClick={() => setActionMessage(null)}
              className="text-emerald-700 hover:text-emerald-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Main Section Navigation: My Listings vs Received Bookings */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            onClick={() => setMainTab('listings')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              mainTab === 'listings'
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <Building2 className="h-4 w-4" />
            <span>My Listings ({listings.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setMainTab('bookings')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              mainTab === 'bookings'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            <BookmarkCheck className="h-4 w-4" />
            <span>Received Bookings</span>
            {pendingBookingsCount > 0 ? (
              <span className="ml-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-400 text-amber-950">
                {pendingBookingsCount} pending
              </span>
            ) : (
              <span className="text-xs opacity-75">({receivedBookings.length})</span>
            )}
          </button>
        </div>

        {/* Listings Tab View */}
        {mainTab === 'listings' && (
          <div className="space-y-4">
            {/* Status Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
              {[
                { id: 'ALL', label: 'All Listings' },
                { id: 'APPROVED', label: 'Approved & Live' },
                { id: 'PENDING', label: 'Under Review' },
                { id: 'REJECTED', label: 'Needs Changes' },
                { id: 'SOLD_OR_RENTED', label: 'Sold / Rented' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3.5 py-1.5 rounded-xl font-semibold transition shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

        {/* Listings Container */}
        <div className="space-y-4">
          {/* Loading State */}
          {isLoading && (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
              <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-2" />
              <p className="text-xs font-semibold text-slate-600">Loading your properties...</p>
            </div>
          )}

          {/* Error State */}
          {!isLoading && isError && (
            <div className="p-8 text-center bg-white rounded-3xl border border-rose-200">
              <AlertCircle className="mx-auto h-8 w-8 text-rose-500 mb-2" />
              <h3 className="text-sm font-bold text-slate-900">Failed to load listings</h3>
              <p className="text-xs text-slate-500 mt-1">
                {error instanceof Error
                  ? error.message
                  : 'Please check your connection and try again.'}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !isError && listings.length === 0 && (
            <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 space-y-4">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                <Building2 className="h-8 w-8" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {statusFilter === 'ALL'
                    ? 'You have not listed any properties yet'
                    : `No properties found under "${statusFilter}"`}
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-sm mx-auto">
                  Submit your property with pictures, location, and price details to connect with
                  verified buyers and tenants.
                </p>
              </div>
              <div>
                <Link
                  to="/owner/listings/create"
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition"
                >
                  <PlusCircle className="h-4 w-4" />
                  <span>List Your First Property</span>
                </Link>
              </div>
            </div>
          )}

          {/* Listings List */}
          {!isLoading &&
            !isError &&
            listings.map((listing) => {
              const coverImg = listing.images?.[0]?.imageUrl || null;
              const formattedPrice = formatDisplayPrice(listing.price, listing.listingType);
              const isCompleted =
                listing.status === 'SOLD_OR_RENTED' ||
                listing.status === 'SOLD' ||
                listing.status === 'RENTED';

              return (
                <div
                  key={listing.id}
                  className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm hover:border-slate-300 transition flex flex-col md:flex-row gap-5 items-start md:items-center justify-between"
                >
                  {/* Left: Thumbnail & Details */}
                  <div className="flex items-start gap-4 flex-1">
                    <div className="h-24 w-28 sm:h-28 sm:w-36 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-100 relative">
                      {coverImg ? (
                        <img
                          src={coverImg}
                          alt={listing.title}
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src =
                              'https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=400&q=80';
                          }}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-300">
                          <Building2 className="h-8 w-8" />
                        </div>
                      )}
                      <span
                        className={`absolute top-1.5 left-1.5 text-[9px] font-black uppercase tracking-wider text-white px-1.5 py-0.5 rounded shadow ${
                          listing.listingType === 'SALE' ? 'bg-emerald-600' : 'bg-teal-600'
                        }`}
                      >
                        {listing.listingType}
                      </span>
                    </div>

                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {renderStatusBadge(listing.status, listing.listingType)}
                        <span className="text-[11px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                          {formatPropertyType(listing.propertyType)}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400">
                          {listing.propertyCode}
                        </span>
                      </div>

                      <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                        <Link
                          to={`/property/${listing.id}`}
                          className="hover:text-emerald-600 transition"
                        >
                          {listing.title}
                        </Link>
                      </h3>

                      <div className="flex items-center gap-1 text-xs text-slate-500 truncate">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                        <span>
                          {listing.locality}, {listing.city}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                        <span className="font-extrabold text-slate-900 text-sm">
                          {formattedPrice}
                        </span>
                        <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                          <Eye className="h-3 w-3" />
                          <span>{listing.viewCount} views</span>
                        </span>
                        {listing.createdAt && (
                          <span className="text-slate-400 flex items-center gap-1 text-[11px]">
                            <Calendar className="h-3 w-3" />
                            <span>
                              {new Date(listing.createdAt).toLocaleDateString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </span>
                          </span>
                        )}
                      </div>

                      {/* Rejection Reason Notice */}
                      {listing.status === 'REJECTED' && listing.rejectionReason && (
                        <div className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                          <strong className="font-semibold text-rose-900">
                            Moderation Feedback:
                          </strong>{' '}
                          {listing.rejectionReason}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Actions Bar */}
                  <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                    {/* View Details */}
                    <Link
                      to={`/property/${listing.id}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                      title="View public page"
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                      <span>View</span>
                    </Link>

                    {/* Edit Listing */}
                    <Link
                      to={`/owner/listings/${listing.id}/edit`}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-emerald-700 transition"
                      title="Edit property details"
                    >
                      <Edit2 className="h-3.5 w-3.5 text-slate-400" />
                      <span>Edit</span>
                    </Link>

                    {/* Mark Sold / Mark Rented Action */}
                    {!isCompleted && listing.status === 'APPROVED' && (
                      <button
                        type="button"
                        onClick={() => setListingToComplete(listing)}
                        className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
                      >
                        <CheckCircle className="h-3.5 w-3.5 text-indigo-600" />
                        <span>{listing.listingType === 'SALE' ? 'Mark Sold' : 'Mark Rented'}</span>
                      </button>
                    )}

                    {/* Delete Action */}
                    <button
                      type="button"
                      onClick={() => setListingToDelete(listing)}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition"
                      title="Delete listing"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
            </div>
          </div>
        )}

        {/* Received Bookings View */}
        {mainTab === 'bookings' && (
          <div className="space-y-4">
            {isBookingsLoading && (
              <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
                <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-2" />
                <p className="text-xs font-semibold text-slate-600">Loading received bookings...</p>
              </div>
            )}

            {!isBookingsLoading && isBookingsError && (
              <div className="p-8 text-center bg-white rounded-3xl border border-rose-200 text-rose-700">
                <AlertCircle className="mx-auto h-8 w-8 mb-2" />
                <p className="text-sm font-bold">Failed to load received bookings</p>
                <button
                  type="button"
                  onClick={() => refetchBookings()}
                  className="mt-3 px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-bold"
                >
                  Retry
                </button>
              </div>
            )}

            {!isBookingsLoading && !isBookingsError && receivedBookings.length === 0 && (
              <div className="p-12 text-center bg-white rounded-3xl border border-slate-200">
                <BookmarkCheck className="mx-auto h-12 w-12 text-slate-300 mb-3" />
                <h3 className="text-base font-bold text-slate-900">No Reservations Received Yet</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                  When seekers reserve one of your approved properties, their details and token deposit will show up here for your confirmation.
                </p>
              </div>
            )}

            {!isBookingsLoading && !isBookingsError && receivedBookings.length > 0 && (
              <div className="space-y-4">
                {receivedBookings.map((b) => {
                  const isPending = b.status === 'PENDING_OWNER';
                  const isConfirmed = b.status === 'CONFIRMED';
                  const isCompleted = b.status === 'COMPLETED';
                  const isRejectedOrCancelled = b.status === 'REJECTED' || b.status === 'CANCELLED';

                  return (
                    <div
                      key={b.id}
                      className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
                    >
                      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                        <div className="space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {renderStatusBadge(b.status as any, b.bookingType === 'SALE_TOKEN' ? 'SALE' : 'RENT')}
                            <span className="font-mono text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                              {b.bookingCode}
                            </span>
                            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
                              {b.bookingType === 'SALE_TOKEN' ? 'Sale Token' : 'Rental Lease'}
                            </span>
                          </div>

                          {b.listing ? (
                            <Link
                              to={`/property/${b.listing.id}`}
                              className="text-base font-bold text-slate-900 hover:text-emerald-600 block transition"
                            >
                              {b.listing.title}
                            </Link>
                          ) : (
                            <span className="text-base font-bold text-slate-900">Property Listing</span>
                          )}

                          {b.listing && (
                            <div className="flex items-center gap-1.5 text-xs text-slate-500">
                              <MapPin className="h-3.5 w-3.5 text-slate-400" />
                              <span>{b.listing.locality}, {b.listing.city}</span>
                              <span className="text-slate-300">•</span>
                              <span className="font-semibold text-slate-700">{formatDisplayPrice(b.listing.price, b.listing.listingType)}</span>
                            </div>
                          )}
                        </div>

                        <div className="text-left md:text-right shrink-0">
                          <div className="text-xs text-slate-500 font-medium">Token Deposited</div>
                          <div className="text-xl font-black text-emerald-700">
                            ₹{b.amount.toLocaleString('en-IN')}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            Status: <span className="font-semibold text-slate-600">{b.paymentStatus}</span>
                          </div>
                        </div>
                      </div>

                      {/* Seeker Contact & Reservation Info */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                        <div>
                          <span className="text-slate-400 block mb-0.5">Applicant / Seeker</span>
                          <span className="font-bold text-slate-800 flex items-center gap-1">
                            <User className="h-3.5 w-3.5 text-emerald-600" />
                            {b.seeker?.name || 'Applicant'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block mb-0.5">Contact</span>
                          <div className="space-y-0.5">
                            {b.seeker?.phone && (
                              <a href={`tel:${b.seeker.phone}`} className="font-medium text-slate-700 hover:text-emerald-700 flex items-center gap-1">
                                <Phone className="h-3 w-3 text-slate-400" />
                                {b.seeker.phone}
                              </a>
                            )}
                            {b.seeker?.email && (
                              <a href={`mailto:${b.seeker.email}`} className="font-medium text-slate-700 hover:text-emerald-700 flex items-center gap-1 truncate">
                                <Mail className="h-3 w-3 text-slate-400" />
                                {b.seeker.email}
                              </a>
                            )}
                          </div>
                        </div>
                        <div>
                          <span className="text-slate-400 block mb-0.5">Schedule / Term</span>
                          <span className="font-bold text-slate-800">
                            {b.moveInDate ? `Move-in: ${new Date(b.moveInDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}` : 'Purchase Reservation'}
                            {b.leaseMonths ? ` (${b.leaseMonths} mo lease)` : ''}
                          </span>
                        </div>
                      </div>

                      {b.cancelReason && (
                        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                          <strong>Note / Reason: </strong>{b.cancelReason}
                        </div>
                      )}

                      {/* Owner Actions */}
                      <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-slate-400">
                          Received on {new Date(b.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </div>

                        <div className="flex items-center gap-2">
                          {isPending && (
                            <>
                              <button
                                type="button"
                                disabled={confirmBookingMutation.isPending}
                                onClick={() => confirmBookingMutation.mutate(b.id)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition disabled:opacity-50"
                              >
                                {confirmBookingMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                                <span>Confirm Reservation</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setBookingToReject(b);
                                  setRejectReason('');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 border border-rose-200 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-bold transition"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Reject</span>
                              </button>
                            </>
                          )}

                          {isConfirmed && (
                            <>
                              <button
                                type="button"
                                onClick={() => setBookingToComplete(b)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition"
                              >
                                <ShieldCheck className="h-3.5 w-3.5" />
                                <span>Complete & Handover</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setBookingToReject(b);
                                  setRejectReason('');
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-xl text-xs font-semibold transition"
                              >
                                <span>Cancel Booking</span>
                              </button>
                            </>
                          )}

                          {isCompleted && (
                            <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-200 inline-flex items-center gap-1">
                              <ShieldCheck className="h-3.5 w-3.5" />
                              <span>Property Handed Over</span>
                            </span>
                          )}

                          {isRejectedOrCancelled && (
                            <span className="text-xs text-slate-500 italic">
                              Reservation closed
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Confirmation Modal: Mark Sold / Rented */}
      {listingToComplete && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <CheckCircle className="h-6 w-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">
                Mark as {listingToComplete.listingType === 'SALE' ? 'Sold' : 'Rented'}?
              </h3>
              <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                Are you sure you want to mark <strong>"{listingToComplete.title}"</strong> as{' '}
                {listingToComplete.listingType === 'SALE' ? 'sold' : 'rented'}? The listing will be
                archived from public search.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setListingToComplete(null)}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={completeMutation.isPending}
                onClick={() => completeMutation.mutate({ id: listingToComplete.id })}
                className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white shadow transition flex items-center justify-center gap-1"
              >
                {completeMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <span>Confirm</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Delete Listing */}
      {listingToDelete && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">Delete Property Listing?</h3>
              <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                Are you sure you want to delete <strong>"{listingToDelete.title}"</strong>? This
                will permanently remove the listing, its images, and associated enquiries. This
                action cannot be undone.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setListingToDelete(null)}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate({ id: listingToDelete.id })}
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow transition flex items-center justify-center gap-1"
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <span>Delete Listing</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Confirmation Modal: Reject Booking */}
      {bookingToReject && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2 text-rose-600 font-bold text-sm">
                <XCircle className="h-4 w-4" />
                <span>Reject / Cancel Booking</span>
              </div>
              <button
                type="button"
                onClick={() => setBookingToReject(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Are you sure you want to decline booking <strong className="text-slate-800">{bookingToReject.bookingCode}</strong>?
              This will release the listing back to <strong className="text-emerald-700">Available</strong> status and initiate a token refund.
            </p>

            <div>
              <label htmlFor="ownerRejectReason" className="block text-xs font-bold text-slate-700 mb-1">
                Reason for Applicant (Required)
              </label>
              <textarea
                id="ownerRejectReason"
                rows={3}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g. Terms mutually not agreed, documentation missing..."
                className="w-full text-xs rounded-xl border border-slate-300 p-2.5 focus:border-rose-500 focus:outline-none"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBookingToReject(null)}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Keep Booking
              </button>
              <button
                type="button"
                disabled={rejectBookingMutation.isPending || !rejectReason.trim()}
                onClick={() =>
                  rejectBookingMutation.mutate({
                    id: bookingToReject.id,
                    reason: rejectReason,
                  })
                }
                className="flex-1 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-xs font-bold text-white shadow transition flex items-center justify-center gap-1 disabled:opacity-50"
              >
                {rejectBookingMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <span>Reject Booking</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Complete & Handover Booking */}
      {bookingToComplete && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div className="text-center">
              <h3 className="text-base font-bold text-slate-900">Finalize & Complete Deal?</h3>
              <p className="mt-1.5 text-xs text-slate-500 leading-relaxed">
                Confirming completion for reservation <strong className="text-slate-800">{bookingToComplete.bookingCode}</strong>.
                This will finalize transaction records and permanently mark the listing as <strong className="text-indigo-700">Sold / Rented</strong>.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBookingToComplete(null)}
                className="flex-1 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={completeBookingMutation.isPending}
                onClick={() => completeBookingMutation.mutate(bookingToComplete.id)}
                className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white shadow transition flex items-center justify-center gap-1"
              >
                {completeBookingMutation.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <span>Complete & Handover</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
