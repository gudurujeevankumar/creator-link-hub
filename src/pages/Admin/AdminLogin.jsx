import { Navigate } from 'react-router-dom';
import { Github, Loader2, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { usePageMeta } from '../../hooks/usePageMeta.js';

export default function AdminLogin() {
  usePageMeta('Admin Login | JEEVAN Creator Link Hub', 'Private administrator login.');
  const { isAuthenticated, checking } = useAuth();

  if (checking) {
    return (
      <div className="admin-login-wrap">
        <div className="admin-login-card">
          <Loader2 size={28} className="spin" aria-hidden="true" />
          <p className="admin-login-card__sub" style={{ marginTop: 12, marginBottom: 0 }}>
            Checking session...
          </p>
        </div>
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return (
    <main className="admin-login-wrap">
      <div className="admin-login-card">
        <div className="brand-mark" style={{ justifyContent: 'center' }}>
          <span className="brand-mark__badge" aria-hidden="true">J</span>
          <span>JEEVAN</span>
        </div>

        <h1 className="admin-login-card__title">Creator Admin Portal</h1>
        <p className="admin-login-card__sub">
          Sign in with your authorized GitHub account to manage Education and Shopping resources.
        </p>

        <a
          href="/.netlify/functions/auth-start"
          className="btn btn-primary"
          style={{ width: '100%' }}
        >
          <Github size={18} aria-hidden="true" />
          Sign in with GitHub
        </a>

        <p className="admin-login-card__note">
          <ShieldCheck
            size={14}
            style={{ verticalAlign: 'text-bottom', marginRight: 4 }}
            aria-hidden="true"
          />
          Access restricted to repository owner (<code>gudurujeevankumar</code>). Sessions expire
          with the GitHub user access token (~8 hours).
        </p>
      </div>
    </main>
  );
}
