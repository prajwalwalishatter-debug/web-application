import React from 'react';

export const PropertyCardSkeleton: React.FC = () => {
  return (
    <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden flex flex-col sm:flex-row animate-pulse">
      <div className="w-full sm:w-48 md:w-56 h-48 sm:h-40 shrink-0 bg-slate-200" />
      <div className="flex-1 p-4 flex flex-col justify-between">
        <div className="space-y-2.5">
          <div className="flex justify-between items-center">
            <div className="h-6 w-28 bg-slate-200 rounded" />
            <div className="h-4 w-16 bg-slate-100 rounded" />
          </div>
          <div className="h-4 w-3/4 bg-slate-200 rounded" />
          <div className="h-3 w-1/2 bg-slate-100 rounded" />
        </div>
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
          <div className="flex gap-4">
            <div className="h-4 w-12 bg-slate-200 rounded" />
            <div className="h-4 w-12 bg-slate-200 rounded" />
            <div className="h-4 w-16 bg-slate-200 rounded" />
          </div>
          <div className="h-4 w-14 bg-slate-100 rounded" />
        </div>
      </div>
    </div>
  );
};
