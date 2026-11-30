import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Home, PlusCircle, Mail, BarChart3 } from 'lucide-react';

export const OwnerDashboardPage: React.FC = () => {
  const { user } = useAuth();

  return (
    <div className="flex-1 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Owner Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage your property listings, track buyer enquiries, and view performance metrics.
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          <Link
            to="/owner/listings/create"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
          >
            <PlusCircle className="h-4 w-4" />
            <span>List New Property</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
            <Home className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">Your Properties</h3>
          <p className="mt-1 text-sm text-slate-600">
            Owner: <span className="font-semibold text-slate-800">{user?.name}</span> ({user?.email}
            )
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="h-10 w-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
            <Mail className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">Enquiries Inbox</h3>
          <p className="mt-1 text-sm text-slate-600">
            View messages from verified property seekers.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="h-10 w-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
            <BarChart3 className="h-5 w-5" />
          </div>
          <h3 className="text-base font-semibold text-slate-900">Performance Analytics</h3>
          <p className="mt-1 text-sm text-slate-600">
            Track listing impressions and map marker clicks.
          </p>
        </div>
      </div>
    </div>
  );
};
