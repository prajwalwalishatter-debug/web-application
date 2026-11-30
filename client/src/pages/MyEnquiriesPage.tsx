import React, { useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { siteName } from '../config/brand';
import { Mail } from 'lucide-react';

export const MyEnquiriesPage: React.FC = () => {
  useEffect(() => {
    document.title = `My Enquiries | ${siteName}`;
  }, []);

  const { user } = useAuth();

  return (
    <div className="flex-1 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
      <div className="pb-6 border-b border-slate-200">
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">My Enquiries</h1>
        <p className="mt-1 text-sm text-slate-600">
          Track property owner responses for enquiries sent from your account ({user?.email}).
        </p>
      </div>

      <div className="mt-8 bg-white rounded-2xl border border-slate-200 p-8 text-center max-w-xl mx-auto">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 mb-4">
          <Mail className="h-6 w-6" />
        </div>
        <h3 className="text-base font-semibold text-slate-900">No active enquiries yet</h3>
        <p className="mt-1 text-sm text-slate-600">
          Explore listings on the map and submit enquiries to connect with property owners directly.
        </p>
      </div>
    </div>
  );
};
