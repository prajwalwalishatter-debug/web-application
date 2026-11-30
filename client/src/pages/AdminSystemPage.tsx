import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiClient, ApiResponse } from '../lib/api';
import { ApiHealthStatus } from '../components/ApiHealthStatus';
import { siteName } from '../config/brand';
import {
  ShieldCheck,
  ArrowLeft,
  Server,
  Database,
  Clock,
  Cpu,
  Layers,
  RefreshCw,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';

interface SystemDiagnostics {
  status: string;
  database: string;
  uptimeSeconds: number;
  memoryUsage: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
    external: number;
  };
  nodeVersion: string;
  environment: string;
  timestamp: string;
}

function formatUptime(seconds: number): string {
  const d = Math.floor(seconds / (3600 * 24));
  const h = Math.floor((seconds % (3600 * 24)) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);

  const parts = [];
  if (d > 0) parts.push(`${d}d`);
  if (h > 0) parts.push(`${h}h`);
  if (m > 0) parts.push(`${m}m`);
  parts.push(`${s}s`);
  return parts.join(' ');
}

function formatBytesMb(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const AdminSystemPage: React.FC = () => {
  useEffect(() => {
    document.title = `System Health | ${siteName}`;
  }, []);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ['admin-system-diagnostics'],
    queryFn: () => apiClient.get<ApiResponse<SystemDiagnostics>>('/admin/system'),
    refetchInterval: 15000,
  });

  const diagnostics = data?.data;

  return (
    <div className="flex-1 py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
      {/* Breadcrumb & Navigation */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          to="/admin/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-emerald-600 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Admin Dashboard</span>
        </Link>

        <div className="inline-flex items-center gap-2 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800 border border-rose-200">
          <ShieldCheck className="h-3.5 w-3.5 text-rose-600" />
          <span>Admin System Access</span>
        </div>
      </div>

      {/* Header */}
      <div className="pb-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            System Health & Diagnostics
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Administrative monitoring for Node.js API server, PostgreSQL connection, and memory
            utilization.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50 transition shrink-0"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin text-emerald-600' : ''}`}
          />
          <span>Refresh Metrics</span>
        </button>
      </div>

      <div className="mt-8 space-y-8">
        {/* 1. API Health Monitor Component (moved from home page) */}
        <div>
          <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
            <Server className="h-4 w-4 text-emerald-600" />
            <span>Express API Health Monitor</span>
          </h2>
          <ApiHealthStatus />
        </div>

        {/* 2. Advanced Administrative System Metrics */}
        <div>
          <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
            <Cpu className="h-4 w-4 text-emerald-600" />
            <span>Process & Host Diagnostics</span>
          </h2>

          {isLoading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 flex flex-col items-center justify-center">
              <Loader2 className="h-6 w-6 text-emerald-600 animate-spin mb-2" />
              <p className="text-xs text-slate-500">Loading system metrics...</p>
            </div>
          ) : isError ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-semibold text-rose-900">Diagnostics Unavailable</h4>
                <p className="text-xs text-rose-700 mt-1">
                  {error instanceof Error ? error.message : 'Failed to query /api/admin/system'}
                </p>
              </div>
            </div>
          ) : diagnostics ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Database Connectivity */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-500">Database Engine</span>
                  <Database className="h-4 w-4 text-slate-400" />
                </div>
                <div className="flex items-center gap-2">
                  {diagnostics.database === 'connected' ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-rose-600" />
                  )}
                  <span className="text-base font-bold text-slate-900 capitalize">
                    {diagnostics.database}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  PostgreSQL (Prisma ORM)
                </span>
              </div>

              {/* Server Uptime */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-500">Process Uptime</span>
                  <Clock className="h-4 w-4 text-slate-400" />
                </div>
                <span className="text-base font-bold text-slate-900 font-mono">
                  {formatUptime(diagnostics.uptimeSeconds)}
                </span>
                <span className="text-[11px] text-slate-400 mt-1 block">Continuous operation</span>
              </div>

              {/* Memory Footprint (Heap Used) */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-500">Heap Memory</span>
                  <Layers className="h-4 w-4 text-slate-400" />
                </div>
                <span className="text-base font-bold text-slate-900 font-mono">
                  {formatBytesMb(diagnostics.memoryUsage.heapUsed)}
                </span>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  of {formatBytesMb(diagnostics.memoryUsage.heapTotal)} allocated
                </span>
              </div>

              {/* Runtime Environment */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-500">Runtime & Node</span>
                  <Server className="h-4 w-4 text-slate-400" />
                </div>
                <span className="text-base font-bold text-slate-900 font-mono">
                  {diagnostics.nodeVersion}
                </span>
                <span className="text-[11px] text-slate-400 mt-1 block capitalize">
                  {diagnostics.environment} mode
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

export default AdminSystemPage;
