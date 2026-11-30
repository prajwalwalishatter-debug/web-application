import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { siteName } from '../config/brand';

export const Footer: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handleListPropertyClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          from: { pathname: '/list-property' },
          message: 'An Owner account is required to list properties. Please sign in or register as an Owner.',
        },
      });
    } else if (user?.role === 'OWNER' || user?.role === 'ADMIN') {
      navigate('/list-property');
    } else {
      navigate('/login', {
        state: {
          from: { pathname: '/list-property' },
          message: 'An Owner account is required to list properties. Please sign in or register as an Owner.',
        },
      });
    }
  };

  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 hover:opacity-90 transition">
            <Building2 className="h-5 w-5 text-emerald-600" />
            <span className="text-sm font-semibold text-slate-800">
              {siteName} — Real Estate Listing Platform
            </span>
          </Link>

          {/* Navigation Links */}
          <nav className="flex flex-wrap items-center gap-5 sm:gap-6 text-xs font-medium text-slate-600">
            <Link to="/search" className="hover:text-emerald-600 transition-colors">
              Map Search
            </Link>

            <button
              type="button"
              onClick={handleListPropertyClick}
              className="hover:text-emerald-600 transition-colors font-medium cursor-pointer"
            >
              List Property
            </button>

            {!isAuthenticated ? (
              <>
                <Link to="/login" className="hover:text-emerald-600 transition-colors">
                  Sign In
                </Link>
                <Link to="/register" className="hover:text-emerald-600 transition-colors">
                  Register
                </Link>
              </>
            ) : (
              <Link
                to={
                  user?.role === 'ADMIN'
                    ? '/admin/dashboard'
                    : user?.role === 'OWNER'
                    ? '/my-listings'
                    : '/my-enquiries'
                }
                className="hover:text-emerald-600 transition-colors"
              >
                Dashboard
              </Link>
            )}

            <Link to="/about" className="hover:text-emerald-600 transition-colors">
              About
            </Link>
          </nav>
        </div>

        <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-400">
          © 2026 {siteName}, MCA Project
        </div>
      </div>
    </footer>
  );
};
