import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/api';
import { CheckCircle2, AlertCircle, Loader2, RefreshCw, Server } from 'lucide-react';

export const ApiHealthStatus: React.FC = () => {
  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['backend-health'],
    queryFn: () => apiClient.checkHealth(),
    retry: 2,
    refetchInterval: 30000, // Periodically check every 30 seconds
  });

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Server className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Backend API Health Monitor</h3>
            <p className="text-xs text-slate-500">
              Live connection check with Node.js Express server
            </p>
          </div>
        </div>

        <button
          onClick={() => void refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50 transition"
          title="Refresh API Status"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin text-emerald-600' : ''}`}
          />
          <span>Check Now</span>
        </button>
      </div>

      <div className="mt-4">
        {isLoading && (
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-4 border border-slate-200/60">
            <Loader2 className="h-5 w-5 animate-spin text-slate-500" />
            <div>
              <p className="text-sm font-medium text-slate-700">Connecting to API...</p>
              <p className="text-xs text-slate-500">Checking endpoint: /api/health</p>
            </div>
          </div>
        )}

        {isError && (
          <div className="flex items-start gap-3 rounded-lg bg-rose-50 p-4 border border-rose-200">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-rose-900">API Unreachable</p>
                <span className="rounded bg-rose-200 px-1.5 py-0.2 text-[10px] font-bold text-rose-800 uppercase">
                  Offline
                </span>
              </div>
              <p className="text-xs text-rose-700 mt-1">
                {error instanceof Error ? error.message : 'Failed to connect to backend server'}
              </p>
              <p className="text-[11px] text-rose-600 mt-2">
                Ensure the Express server is running on{' '}
                <code className="font-mono bg-rose-100 px-1 py-0.5 rounded">
                  http://localhost:5000
                </code>
                .
              </p>
            </div>
          </div>
        )}

        {data && (
          <div className="flex items-start gap-3 rounded-lg bg-emerald-50 p-4 border border-emerald-200">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-emerald-950">Backend Online</p>
                  <span className="rounded bg-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800 uppercase tracking-wide">
                    HTTP 200 OK
                  </span>
                </div>
                <span className="text-[11px] text-emerald-700">
                  {new Date(data.timestamp).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-xs text-emerald-800 mt-1">
                Response: <span className="font-medium">{data.message}</span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-emerald-700 font-mono">
                <span>Timestamp: {data.timestamp}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
