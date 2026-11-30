import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { siteName } from '../config/brand';
import { ShieldCheck, Users, Building, FileText, Server, ArrowRight, BookmarkCheck } from 'lucide-react';

export const AdminDashboardPage: React.FC = () => {
  useEffect(() => {
    document.title = `Admin Dashboard | ${siteName}`;
  }, []);

  const { user } = useAuth();

  return (
    <div className="flex-1 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
      <div className="pb-6 border-b border-slate-200">
        <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800 border border-rose-200 mb-3">
          <ShieldCheck className="h-3.5 w-3.5 text-rose-600" />
          <span>Strict Administrator Access Only</span>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
          Admin Control Center
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Welcome, {user?.name}. Listing moderation, audit log inspection, user management, and
          system health monitoring.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
        {/* Bookings Management */}
        <Link
          to="/admin/bookings"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between"
        >
          <div>
            <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <BookmarkCheck className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 group-hover:text-emerald-600 transition-colors">
              Bookings & Reservations
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Platform-wide reservation oversight, token tracking, status auditing, and admin cancellation.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-600">
            <span>Manage All Bookings</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        {/* System Health Monitor */}
        <Link
          to="/admin/system"
          className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:border-emerald-500 hover:shadow-md transition-all flex flex-col justify-between"
        >
          <div>
            <div className="h-10 w-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Server className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 group-hover:text-emerald-600 transition-colors">
              System Health
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Live Express API status, PostgreSQL readiness, uptime, and host memory diagnostics.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-teal-600">
            <span>View Diagnostics</span>
            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </div>
        </Link>

        {/* Listing Moderation */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="h-10 w-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center mb-4">
              <Building className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Listing Moderation</h3>
            <p className="mt-1 text-sm text-slate-600">
              Review pending listings and manage moderation queues.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-400">
            Queue active
          </div>
        </div>

        {/* User Management */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
              <Users className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">User Management</h3>
            <p className="mt-1 text-sm text-slate-600">
              Audit user roles, active accounts, and suspension flags.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-400">
            RBAC enforced
          </div>
        </div>

        {/* Security Audit Logs */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
          <div>
            <div className="h-10 w-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
              <FileText className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Security Audit Logs</h3>
            <p className="mt-1 text-sm text-slate-600">
              Immutable administrative mutation logs and event trails.
            </p>
          </div>
          <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-400">
            Audit logging active
          </div>
        </div>
      </div>
    </div>
  );
};
