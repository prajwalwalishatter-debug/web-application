import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { siteName } from '../config/brand';
import { themeConfig } from '../config/theme';
import {
  Building2,
  Lock,
  Mail,
  User,
  AlertCircle,
  ArrowRight,
  Loader2,
  Home,
  Search,
  Phone,
} from 'lucide-react';

export const RegisterPage: React.FC = () => {
  useEffect(() => {
    document.title = `Register | ${siteName}`;
  }, []);

  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<'SEEKER' | 'OWNER'>('SEEKER');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  }>({});

  const validate = (): boolean => {
    const errors: {
      name?: string;
      email?: string;
      password?: string;
      confirmPassword?: string;
    } = {};

    if (!name.trim()) {
      errors.name = 'Full name is required';
    } else if (name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters';
    }

    if (!email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address';
    }

    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters long';
    } else if (!/[a-zA-Z]/.test(password) || !/[0-9]/.test(password)) {
      errors.password = 'Password must contain at least one letter and one number';
    }

    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!validate()) return;

    setIsLoading(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
        role,
      });

      // Navigate to homepage or owner route
      if (role === 'OWNER') {
        navigate('/owner/dashboard');
      } else {
        navigate('/');
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to connect to authentication server. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 overflow-hidden min-h-[calc(100vh-8rem)]">
      {/* Background Wallpaper Container */}
      <div
        className="absolute inset-0 z-0 pointer-events-none select-none overflow-hidden"
        aria-hidden="true"
      >
        <picture className="w-full h-full block">
          <source
            media="(max-width: 768px)"
            srcSet={themeConfig.hero.mobileWebp}
            type="image/webp"
          />
          <source
            media="(min-width: 769px)"
            srcSet={themeConfig.hero.desktopWebp}
            type="image/webp"
          />
          <img
            src={themeConfig.hero.svgFallback}
            alt=""
            width={themeConfig.hero.width}
            height={themeConfig.hero.height}
            className="w-full h-full object-cover object-center"
          />
        </picture>
        <div className="absolute inset-0 bg-white/70 backdrop-blur-[0.5px] [background:var(--bg-hero-overlay)]" />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-8">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2 mb-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow">
              <Building2 className="h-7 w-7" />
            </div>
          </Link>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900">
            Create your <span className="text-emerald-600">{siteName}</span> account
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Join thousands exploring geo-tagged properties, saving favorites, and listing real
            estate.
          </p>
        </div>

        {/* Server Error Alert */}
        {errorMessage && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Registration failed</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        <form
          className="mt-8 space-y-5 bg-white p-6 sm:p-8 rounded-2xl shadow-md border border-slate-200"
          onSubmit={handleSubmit}
        >
          {/* Account Role Selector */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Select Account Type
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('SEEKER')}
                className={`flex flex-col items-center justify-center p-3.5 rounded-xl border-2 transition-all ${
                  role === 'SEEKER'
                    ? 'border-emerald-600 bg-emerald-50/70 text-emerald-900 font-semibold shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <Search
                  className={`h-5 w-5 mb-1 ${role === 'SEEKER' ? 'text-emerald-600' : 'text-slate-400'}`}
                />
                <span className="text-sm">Property Seeker</span>
                <span className="text-[11px] text-slate-500 font-normal mt-0.5 text-center">
                  Search & Enquire
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRole('OWNER')}
                className={`flex flex-col items-center justify-center p-3.5 rounded-xl border-2 transition-all ${
                  role === 'OWNER'
                    ? 'border-emerald-600 bg-emerald-50/70 text-emerald-900 font-semibold shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <Home
                  className={`h-5 w-5 mb-1 ${role === 'OWNER' ? 'text-emerald-600' : 'text-slate-400'}`}
                />
                <span className="text-sm">Property Owner</span>
                <span className="text-[11px] text-slate-500 font-normal mt-0.5 text-center">
                  List & Manage
                </span>
              </button>
            </div>
            {role === 'OWNER' && (
              <p className="mt-2 text-xs text-emerald-700 bg-emerald-50 rounded-lg p-2 border border-emerald-100">
                ⭐ Property owners can create geo-tagged listings, upload high-resolution images,
                track visitor views, and receive direct buyer/tenant enquiries.
              </p>
            )}
          </div>

          {/* Full Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-slate-700">
              Full Name
            </label>
            <div className="mt-1.5 relative rounded-lg shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <User className="h-4 w-4" />
              </div>
              <input
                id="name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
                }}
                disabled={isLoading}
                placeholder="Rohan Sharma"
                className={`block w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border ${
                  fieldErrors.name
                    ? 'border-rose-300 focus:ring-rose-500 focus:border-rose-500'
                    : 'border-slate-300 focus:ring-emerald-500 focus:border-emerald-500'
                } focus:outline-none focus:ring-2`}
              />
            </div>
            {fieldErrors.name && (
              <p className="mt-1.5 text-xs text-rose-600 font-medium">{fieldErrors.name}</p>
            )}
          </div>

          {/* Email Address */}
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-slate-700">
              Email Address
            </label>
            <div className="mt-1.5 relative rounded-lg shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Mail className="h-4 w-4" />
              </div>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
                disabled={isLoading}
                placeholder="rohan@example.com"
                className={`block w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border ${
                  fieldErrors.email
                    ? 'border-rose-300 focus:ring-rose-500 focus:border-rose-500'
                    : 'border-slate-300 focus:ring-emerald-500 focus:border-emerald-500'
                } focus:outline-none focus:ring-2`}
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1.5 text-xs text-rose-600 font-medium">{fieldErrors.email}</p>
            )}
          </div>

          {/* Phone (Optional) */}
          <div>
            <label htmlFor="phone" className="block text-sm font-medium text-slate-700">
              Phone Number <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <div className="mt-1.5 relative rounded-lg shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Phone className="h-4 w-4" />
              </div>
              <input
                id="phone"
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={isLoading}
                placeholder="+91 98765 43210"
                className="block w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:ring-emerald-500 focus:border-emerald-500 focus:outline-none focus:ring-2"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-slate-700">
              Password
            </label>
            <div className="mt-1.5 relative rounded-lg shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="h-4 w-4" />
              </div>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password)
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }}
                disabled={isLoading}
                placeholder="At least 8 characters (letters & numbers)"
                className={`block w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border ${
                  fieldErrors.password
                    ? 'border-rose-300 focus:ring-rose-500 focus:border-rose-500'
                    : 'border-slate-300 focus:ring-emerald-500 focus:border-emerald-500'
                } focus:outline-none focus:ring-2`}
              />
            </div>
            {fieldErrors.password && (
              <p className="mt-1.5 text-xs text-rose-600 font-medium">{fieldErrors.password}</p>
            )}
          </div>

          {/* Confirm Password */}
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-slate-700">
              Confirm Password
            </label>
            <div className="mt-1.5 relative rounded-lg shadow-sm">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Lock className="h-4 w-4" />
              </div>
              <input
                id="confirmPassword"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword)
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: undefined }));
                }}
                disabled={isLoading}
                placeholder="Re-enter your password"
                className={`block w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg border ${
                  fieldErrors.confirmPassword
                    ? 'border-rose-300 focus:ring-rose-500 focus:border-rose-500'
                    : 'border-slate-300 focus:ring-emerald-500 focus:border-emerald-500'
                } focus:outline-none focus:ring-2`}
              />
            </div>
            {fieldErrors.confirmPassword && (
              <p className="mt-1.5 text-xs text-rose-600 font-medium">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 border border-transparent rounded-lg shadow-sm text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-emerald-500 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isLoading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Creating account...</span>
              </>
            ) : (
              <>
                <span>Create Account</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <div className="pt-2 text-center text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-emerald-600 hover:text-emerald-500">
              Sign In
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};
