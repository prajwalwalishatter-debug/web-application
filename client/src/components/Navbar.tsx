import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { siteName } from '../config/brand';
import {
  Building2,
  Compass,
  PlusCircle,
  UserCircle2,
  LogOut,
  ChevronDown,
  LayoutDashboard,
  Mail,
  ShieldCheck,
  BookmarkCheck,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleListPropertyClick = () => {
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: { pathname: '/list-property' },
          message: 'Sign in or create an owner account to list your property.',
        },
      });
    } else if (user?.role === 'OWNER' || user?.role === 'ADMIN') {
      navigate('/list-property');
    } else {
      // Seekers attempting to list property are directed to unauthorized
      navigate('/unauthorized');
    }
  };

  const handleLogout = async () => {
    setIsMenuOpen(false);
    await logout();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Building2 className="h-6 w-6" />
          </div>
          <span className="text-xl font-bold tracking-tight text-slate-900">
            {siteName}
          </span>
        </Link>

        {/* Navigation & Auth Controls */}
        <nav className="flex items-center gap-1 sm:gap-4">
          <Link
            to="/search"
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <Compass className="h-4 w-4 text-emerald-600" />
            <span>Map Search</span>
          </Link>

          {/* List Property Action */}
          <button
            type="button"
            onClick={handleListPropertyClick}
            className="hidden md:flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors"
            title="Listings management"
          >
            <PlusCircle className="h-4 w-4 text-slate-500" />
            <span>List Property</span>
          </button>

          <div className="h-5 w-px bg-slate-200 mx-1 hidden sm:block" />

          {/* Authenticated User Menu vs Visitor Sign In */}
          {isAuthenticated && user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setIsMenuOpen(!isMenuOpen)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                aria-expanded={isMenuOpen}
                aria-haspopup="true"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 font-semibold text-xs">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-semibold text-slate-900 leading-none">
                    {user.name}
                  </span>
                  <span className="text-[10px] font-medium text-emerald-600 capitalize">
                    {user.role.toLowerCase()}
                  </span>
                </div>
                <ChevronDown className="h-4 w-4 text-slate-400" />
              </button>

              {/* Dropdown Menu */}
              {isMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white py-2 shadow-lg ring-1 ring-black ring-opacity-5 z-50">
                  <div className="px-4 py-2 border-b border-slate-100">
                    <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                    <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    <div className="mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Role: {user.role}
                    </div>
                  </div>

                  <div className="py-1">
                    {user.role === 'OWNER' && (
                      <>
                        <Link
                          to="/my-listings"
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition"
                        >
                          <Building2 className="h-4 w-4 text-emerald-600" />
                          <span>My Listings</span>
                        </Link>
                        <Link
                          to="/my-listings?tab=bookings"
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition"
                        >
                          <BookmarkCheck className="h-4 w-4 text-emerald-600" />
                          <span>Received Bookings</span>
                        </Link>
                        <Link
                          to="/list-property"
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition"
                        >
                          <PlusCircle className="h-4 w-4 text-emerald-600" />
                          <span>List New Property</span>
                        </Link>
                        <Link
                          to="/owner/dashboard"
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition"
                        >
                          <LayoutDashboard className="h-4 w-4 text-slate-500" />
                          <span>Owner Dashboard</span>
                        </Link>
                      </>
                    )}

                    {user.role === 'ADMIN' && (
                      <>
                        <Link
                          to="/admin/dashboard"
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition"
                        >
                          <ShieldCheck className="h-4 w-4 text-rose-600" />
                          <span>Admin Control Center</span>
                        </Link>
                        <Link
                          to="/admin/bookings"
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition"
                        >
                          <BookmarkCheck className="h-4 w-4 text-emerald-600" />
                          <span>All Bookings</span>
                        </Link>
                      </>
                    )}

                    {user.role === 'SEEKER' && (
                      <>
                        <Link
                          to="/my-bookings"
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition"
                        >
                          <BookmarkCheck className="h-4 w-4 text-emerald-600" />
                          <span>My Bookings</span>
                        </Link>
                        <Link
                          to="/my-enquiries"
                          onClick={() => setIsMenuOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 transition"
                        >
                          <Mail className="h-4 w-4 text-teal-600" />
                          <span>My Enquiries</span>
                        </Link>
                      </>
                    )}
                  </div>

                  <div className="border-t border-slate-100 pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50 transition text-left"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
            >
              <UserCircle2 className="h-4 w-4" />
              <span>Sign In</span>
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
};
