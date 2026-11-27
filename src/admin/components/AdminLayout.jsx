import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ExternalLink,
  Eye,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useAdminDraft } from '../../context/AdminDraftContext.jsx';
import PublishingStatus from '../../components/PublishingStatus/PublishingStatus.jsx';
import DraftPreviewModal from './DraftPreviewModal.jsx';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const {
    draftCount,
    publishStatus,
    publishResult,
    publishError,
    publishBatch,
    discardDrafts,
  } = useAdminDraft();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  const navItems = [
    { to: '/admin/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { to: '/admin/education', label: 'Education', Icon: BookOpen },
    { to: '/admin/shop', label: 'Shopping', Icon: ShoppingBag },
    { to: '/admin/categories', label: 'Categories', Icon: FolderKanban },
    { to: '/admin/settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <div className="admin-shell">
      {/* Mobile Top Bar (<900px) */}
      <div className="admin-mobile-bar">
        <span className="brand-mark">
          <LayoutDashboard size={18} color="var(--accent-primary)" aria-hidden="true" />
          <span>Jeevan Admin</span>
        </span>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-label="Toggle admin menu"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`admin-sidebar${mobileOpen ? ' admin-sidebar--open' : ''}`}>
        <div>
          <div className="brand-mark" style={{ padding: '0 8px' }}>
            <LayoutDashboard size={18} color="var(--accent-primary)" aria-hidden="true" />
            <span>Jeevan Admin</span>
          </div>

          <nav className="admin-nav" aria-label="Admin navigation">
            {navItems.map(({ to, label, Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `admin-nav__link${isActive ? ' admin-nav__link--active' : ''}`
                }
              >
                <Icon size={18} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="admin-sidebar__footer">
          <button
            type="button"
            className="admin-nav__link"
            onClick={() => {
              setMobileOpen(false);
              setShowPreview(true);
            }}
          >
            <Eye size={18} aria-hidden="true" />
            Preview Drafts
          </button>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="admin-nav__link"
          >
            <ExternalLink size={18} aria-hidden="true" />
            Preview Live Site
          </a>

          <button type="button" className="admin-nav__link" onClick={handleLogout}>
            <LogOut size={18} aria-hidden="true" />
            Logout
          </button>

          <div className="admin-user-chip">
            Signed in as <strong>{user?.login}</strong>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="admin-content">
        <PublishingStatus
          status={publishStatus}
          draftCount={draftCount}
          result={publishResult}
          error={publishError}
          onPublish={publishBatch}
          onDiscardDraft={discardDrafts}
        />

        <Outlet context={{ openDraftPreview: () => setShowPreview(true) }} />
      </main>

      {showPreview && <DraftPreviewModal onClose={() => setShowPreview(false)} />}
    </div>
  );
}
