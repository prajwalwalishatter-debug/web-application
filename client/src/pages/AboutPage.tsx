import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { siteName } from '../config/brand';
import {
  Building2,
  Compass,
  ShieldCheck,
  Server,
  Layers,
  ArrowRight,
  Database,
  Users,
} from 'lucide-react';

export const AboutPage: React.FC = () => {
  useEffect(() => {
    document.title = `About | ${siteName}`;
  }, []);

  return (
    <div className="flex-1 py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full space-y-12">
      {/* Header & Academic Badge */}
      <section className="text-center max-w-3xl mx-auto">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 border border-emerald-200 mb-4">
          <Building2 className="h-3.5 w-3.5 text-emerald-600" />
          <span>Master of Computer Applications (MCA) Project</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
          About <span className="text-emerald-600">{siteName}</span>
        </h1>
        <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
          {siteName} is a full-stack real estate listing and discovery platform with interactive map
          search, server-side authorization, and moderation workflows.
        </p>
      </section>

      {/* Core Architectural Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="h-10 w-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
            <Compass className="h-5 w-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Interactive Map Search</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Built using OpenStreetMap and Leaflet with marker clustering. Viewport-driven spatial queries
            dynamically synchronize properties with bounding box coordinates as the user pans or zooms.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="h-10 w-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mb-4">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">Role-Based Access Control</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Strict multi-role authorization for Seekers, Owners, and Administrators. Features secure JWT
            access and refresh token sessions with complete audit logging.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="h-10 w-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
            <Database className="h-5 w-5" />
          </div>
          <h2 className="text-base font-bold text-slate-900">PostgreSQL & Prisma ORM</h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Relational schema powering listings, spatial coordinates, multi-criteria filtering,
            catalog amenities, favorites, and buyer enquiry management.
          </p>
        </div>
      </section>

      {/* Technology Stack Grid */}
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900 mb-6">Technical Specifications</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 text-sm">
          <div>
            <h3 className="font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
              <Layers className="h-4 w-4 text-emerald-600" />
              Frontend
            </h3>
            <ul className="space-y-1 text-slate-600 text-xs">
              <li>React 18 & TypeScript</li>
              <li>Tailwind CSS</li>
              <li>TanStack Query v5</li>
              <li>Leaflet & MarkerCluster</li>
              <li>React Router v6</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
              <Server className="h-4 w-4 text-emerald-600" />
              Backend
            </h3>
            <ul className="space-y-1 text-slate-600 text-xs">
              <li>Node.js & Express</li>
              <li>TypeScript Strict Mode</li>
              <li>Zod Schema Validation</li>
              <li>Helmet & Rate Limiting</li>
              <li>Centralized Error Handling</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
              <Database className="h-4 w-4 text-emerald-600" />
              Data Layer
            </h3>
            <ul className="space-y-1 text-slate-600 text-xs">
              <li>PostgreSQL 16</li>
              <li>Prisma ORM</li>
              <li>Spatial Bounding Queries</li>
              <li>Automated Migrations</li>
              <li>Idempotent Seed Scripts</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-slate-900 flex items-center gap-1.5 mb-2">
              <Users className="h-4 w-4 text-emerald-600" />
              User Roles
            </h3>
            <ul className="space-y-1 text-slate-600 text-xs">
              <li>Seeker: Discover & Inquire</li>
              <li>Owner: List & Manage</li>
              <li>Admin: Moderate & Audit</li>
              <li>Visitor: Map Exploration</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Navigation CTA */}
      <section className="text-center pt-4">
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            to="/search"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow hover:bg-emerald-700 transition"
          >
            <Compass className="h-4 w-4" />
            <span>Explore Map Search</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
          >
            <span>Back to Home</span>
          </Link>
        </div>
      </section>
    </div>
  );
};
