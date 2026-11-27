import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { AdminDraftProvider } from './context/AdminDraftContext.jsx';
import Home from './pages/Home/Home.jsx';
import Education from './pages/Education/Education.jsx';
import Shop from './pages/Shop/Shop.jsx';

const AdminLogin = lazy(() => import('./pages/Admin/AdminLogin.jsx'));
const AdminCallback = lazy(() => import('./pages/Admin/AdminCallback.jsx'));
const AdminLayout = lazy(() => import('./admin/components/AdminLayout.jsx'));
const AdminDashboard = lazy(() => import('./pages/Admin/AdminDashboard.jsx'));
const ResourceManager = lazy(() => import('./admin/managers/ResourceManager.jsx'));
const CategoriesManager = lazy(() => import('./admin/managers/CategoriesManager.jsx'));
const SettingsManager = lazy(() => import('./admin/managers/SettingsManager.jsx'));

function PageFallback() {
  return (
    <div className="admin-login-wrap">
      <Loader2 size={28} className="spin" color="var(--accent-primary)" aria-label="Loading" />
    </div>
  );
}

function ProtectedAdminRoute() {
  const { isAuthenticated, checking } = useAuth();

  if (checking) {
    return <PageFallback />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  return (
    <AdminDraftProvider>
      <AdminLayout>
        <Outlet />
      </AdminLayout>
    </AdminDraftProvider>
  );
}

function NotFound() {
  return (
    <main className="admin-login-wrap">
      <div className="admin-login-card">
        <h1 className="admin-login-card__title">Page Not Found</h1>
        <p className="admin-login-card__sub">
          The page you are looking for does not exist.
        </p>
        <Link to="/" className="btn btn-primary" style={{ width: '100%' }}>
          Go to Homepage
        </Link>
      </div>
    </main>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<PageFallback />}>
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Home />} />
              <Route path="/education" element={<Education />} />
              <Route path="/shop" element={<Shop />} />

              {/* Admin auth routes */}
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin/callback" element={<AdminCallback />} />

              {/* Protected admin routes */}
              <Route path="/admin" element={<ProtectedAdminRoute />}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="education" element={<ResourceManager section="education" />} />
                <Route path="shop" element={<ResourceManager section="shopping" />} />
                <Route path="categories" element={<CategoriesManager />} />
                <Route path="settings" element={<SettingsManager />} />
              </Route>

              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
