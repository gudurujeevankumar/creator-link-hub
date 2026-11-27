import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, Loader2 } from 'lucide-react';
import { exchangeOAuthCode } from '../../services/adminService.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AdminCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [error, setError] = useState(null);

  useEffect(() => {
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const oauthError = searchParams.get('error_description') || searchParams.get('error');

    if (oauthError) {
      setError(`GitHub authorization failed: ${oauthError}`);
      return;
    }

    if (!code || !state) {
      setError('Missing authorization code or state parameter.');
      return;
    }

    let cancelled = false;
    async function completeLogin() {
      try {
        const result = await exchangeOAuthCode(code, state);
        if (cancelled) return;
        if (result.success && result.login) {
          setUser({ login: result.login, expiresAt: result.expiresAt || null });
          navigate('/admin/dashboard', { replace: true });
        } else {
          setError('Unexpected response from authentication server.');
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Authentication failed.');
        }
      }
    }

    completeLogin();
    return () => {
      cancelled = true;
    };
  }, [searchParams, navigate, setUser]);

  return (
    <main className="admin-login-wrap">
      <div className="admin-login-card">
        {error ? (
          <>
            <AlertCircle size={32} color="var(--status-failed)" aria-hidden="true" />
            <h1 className="admin-login-card__title">Authentication Failed</h1>
            <p className="admin-login-card__sub" role="alert">
              {error}
            </p>
            <Link to="/admin/login" className="btn btn-primary" style={{ width: '100%' }}>
              Back to Login
            </Link>
          </>
        ) : (
          <>
            <Loader2 size={32} className="spin" color="var(--accent-primary)" aria-hidden="true" />
            <h1 className="admin-login-card__title">Verifying GitHub Session</h1>
            <p className="admin-login-card__sub" style={{ marginBottom: 0 }}>
              Validating PKCE challenge, repository permissions, and encrypted session...
            </p>
          </>
        )}
      </div>
    </main>
  );
}
