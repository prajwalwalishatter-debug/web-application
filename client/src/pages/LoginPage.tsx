import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { siteName } from '../config/brand';
import { themeConfig } from '../config/theme';
import { Building2, Eye, EyeOff, Lock, Mail, AlertCircle, ArrowRight, Loader2 } from 'lucide-react';

export const LoginPage: React.FC = () => {
  useEffect(() => {
    document.title = `Sign In | ${siteName}`;
  }, []);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Redirect destination or message passed in location state
  const from =
    (location.state as { from?: { pathname: string }; message?: string })?.from?.pathname || '/';
  const noticeMessage = (location.state as { message?: string })?.message;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const validate = (): boolean => {
    const errors: { email?: string; password?: string } = {};

    if (!email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address';
    }

    if (!password) {
      errors.password = 'Password is required';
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
      await login({ email: email.trim(), password });
      navigate(from, { replace: true });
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
            Welcome back to <span className="text-emerald-600">{siteName}</span>
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to manage your property listings, view saved favorites, and respond to
            enquiries.
          </p>
        </div>

        {/* Notice Message from protected redirects */}
        {noticeMessage && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            {noticeMessage}
          </div>
        )}

        {/* Server Error Message Alert */}
        {errorMessage && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Sign in failed</p>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
          </div>
        )}

        <form
          className="mt-8 space-y-5 bg-white p-6 sm:p-8 rounded-2xl shadow-md border border-slate-200"
          onSubmit={handleSubmit}
        >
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
                placeholder="name@example.com"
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
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password)
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                }}
                disabled={isLoading}
                placeholder="••••••••"
                className={`block w-full pl-10 pr-10 py-2.5 text-sm rounded-lg border ${
                  fieldErrors.password
                    ? 'border-rose-300 focus:ring-rose-500 focus:border-rose-500'
                    : 'border-slate-300 focus:ring-emerald-500 focus:border-emerald-500'
                } focus:outline-none focus:ring-2`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1.5 text-xs text-rose-600 font-medium">{fieldErrors.password}</p>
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
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>

          <div className="pt-2 text-center text-sm text-slate-600">
            Don't have an account yet?{' '}
            <Link to="/register" className="font-semibold text-emerald-600 hover:text-emerald-500">
              Create an account
            </Link>
          </div>
        </form>

        {/* Demo credentials hint for development & testing */}
        <div className="rounded-xl border border-slate-200 bg-white/70 backdrop-blur p-4 text-xs text-slate-600">
          <p className="font-semibold text-slate-800 mb-1">Quick Demo Logins (Development):</p>
          <ul className="space-y-0.5 list-disc list-inside">
            <li>
              <span className="font-medium text-slate-700">Admin:</span> admin@estatepulse.com
            </li>
            <li>
              <span className="font-medium text-slate-700">Owner:</span> owner1@estatepulse.com
            </li>
            <li>
              <span className="font-medium text-slate-700">Seeker:</span> seeker1@estatepulse.com
            </li>
            <li>
              <span className="font-medium text-slate-700">Password:</span> EstatePulseDev2026!
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
