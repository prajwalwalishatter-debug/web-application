import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { PropertyDetailPage } from './pages/PropertyDetailPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { UnauthorizedPage } from './pages/UnauthorizedPage';
import { AboutPage } from './pages/AboutPage';
import { ListPropertyPage } from './pages/ListPropertyPage';
import { MyListingsPage } from './pages/MyListingsPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminSystemPage } from './pages/AdminSystemPage';
import { AdminBookingsPage } from './pages/AdminBookingsPage';
import { MyEnquiriesPage } from './pages/MyEnquiriesPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { ProtectedRoute } from './components/ProtectedRoute';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 10, // 10 seconds
    },
  },
});

export const App: React.FC = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <div className="flex flex-col min-h-screen">
            <Navbar />
            <main className="flex-1 flex flex-col">
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/search" element={<SearchPage />} />
                <Route path="/property/:id" element={<PropertyDetailPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/unauthorized" element={<UnauthorizedPage />} />

                {/* Owner Protected Routes */}
                <Route
                  path="/my-listings"
                  element={
                    <ProtectedRoute roles={['OWNER', 'ADMIN']}>
                      <MyListingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/list-property"
                  element={
                    <ProtectedRoute roles={['OWNER', 'ADMIN']}>
                      <ListPropertyPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/owner/dashboard"
                  element={
                    <ProtectedRoute roles={['OWNER', 'ADMIN']}>
                      <MyListingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/owner/listings/create"
                  element={
                    <ProtectedRoute roles={['OWNER', 'ADMIN']}>
                      <ListPropertyPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/owner/listings/:id/edit"
                  element={
                    <ProtectedRoute roles={['OWNER', 'ADMIN']}>
                      <ListPropertyPage />
                    </ProtectedRoute>
                  }
                />

                {/* Admin Protected Routes */}
                <Route
                  path="/admin/dashboard"
                  element={
                    <ProtectedRoute roles={['ADMIN']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/system"
                  element={
                    <ProtectedRoute roles={['ADMIN']}>
                      <AdminSystemPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/bookings"
                  element={
                    <ProtectedRoute roles={['ADMIN']}>
                      <AdminBookingsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Seeker / User Protected Routes */}
                <Route
                  path="/my-bookings"
                  element={
                    <ProtectedRoute roles={['SEEKER', 'OWNER', 'ADMIN']}>
                      <MyBookingsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-enquiries"
                  element={
                    <ProtectedRoute roles={['SEEKER', 'OWNER', 'ADMIN']}>
                      <MyEnquiriesPage />
                    </ProtectedRoute>
                  }
                />

                {/* 404 Not Found Catch-All */}
                <Route
                  path="*"
                  element={
                    <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50">
                      <div className="max-w-md w-full bg-white p-8 rounded-2xl shadow-sm border border-slate-200">
                        <h2 className="text-3xl font-extrabold text-slate-800">404</h2>
                        <h3 className="mt-2 text-lg font-semibold text-slate-700">
                          Page Not Found
                        </h3>
                        <p className="mt-2 text-sm text-slate-500">
                          The requested page does not exist or may have been moved.
                        </p>
                        <div className="mt-6">
                          <Link
                            to="/"
                            className="inline-flex items-center justify-center rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition"
                          >
                            Back to Home
                          </Link>
                        </div>
                      </div>
                    </div>
                  }
                />
              </Routes>
            </main>
            <Footer />
          </div>
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
