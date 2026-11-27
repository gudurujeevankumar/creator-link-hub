import { Link, useOutletContext } from 'react-router-dom';
import { BookOpen, Eye, Loader2, RefreshCw, ShoppingBag } from 'lucide-react';
import { useAdminDraft } from '../../context/AdminDraftContext.jsx';
import { formatDisplayDate } from '../../utils/dateUtils.js';

export default function AdminDashboard() {
  const {
    draft,
    draftCount,
    loading,
    loadError,
    lastPublishedAt,
    reloadContent,
  } = useAdminDraft();
  const { openDraftPreview } = useOutletContext();

  const eduList = draft.education.resources || [];
  const shopList = draft.shopping.products || [];
  const allItems = [
    ...eduList.map((i) => ({ ...i, _section: 'Education' })),
    ...shopList.map((i) => ({ ...i, _section: 'Shopping' })),
  ];

  const activeCount = allItems.filter((i) => i.active === true).length;
  const inactiveCount = allItems.length - activeCount;
  const featuredCount = allItems.filter((i) => i.featured === true).length;

  const recentItems = [...allItems]
    .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')))
    .slice(0, 6);

  return (
    <div>
      <div className="admin-page-head">
        <h1 className="admin-page-head__title">Dashboard Overview</h1>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={reloadContent}>
            <RefreshCw size={15} aria-hidden="true" />
            Sync from GitHub
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={openDraftPreview}>
            <Eye size={15} aria-hidden="true" />
            Preview Drafts
          </button>
        </div>
      </div>

      {loading ? (
        <div className="state-box">
          <Loader2 size={24} className="spin" aria-hidden="true" />
          <p className="state-box__title">Loading repository content...</p>
        </div>
      ) : loadError ? (
        <div className="state-box">
          <p className="state-box__title">Could not load repository content</p>
          <p className="state-box__desc">{loadError}</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={reloadContent}>
            Retry
          </button>
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-card__label">Education Resources</div>
              <div className="stat-card__value">{eduList.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Shopping Products</div>
              <div className="stat-card__value">{shopList.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Active / Inactive</div>
              <div className="stat-card__value">
                {activeCount} <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>/ {inactiveCount}</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card__label">Featured / Drafts</div>
              <div className="stat-card__value">
                {featuredCount} <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>/ {draftCount}</span>
              </div>
            </div>
          </div>

          <div className="admin-panel">
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <div>
                <h2 style={{ margin: '0 0 4px', fontSize: '1rem' }}>Quick Actions</h2>
                <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--text-muted)' }}>
                  Last successful publication:{' '}
                  {lastPublishedAt ? new Date(lastPublishedAt).toLocaleString() : 'None in this session'}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Link to="/admin/education" className="btn btn-primary btn-sm">
                  <BookOpen size={15} aria-hidden="true" />
                  Manage Education
                </Link>
                <Link to="/admin/shop" className="btn btn-secondary btn-sm">
                  <ShoppingBag size={15} aria-hidden="true" />
                  Manage Shopping
                </Link>
              </div>
            </div>
          </div>

          <div className="admin-panel">
            <h2 style={{ marginTop: 0, fontSize: '1rem' }}>Recent Additions</h2>
            {recentItems.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                No resources or products added yet. Use the managers in the sidebar to add content.
              </p>
            ) : (
              <div className="admin-table-list">
                {recentItems.map((item) => (
                  <div key={`${item._section}-${item.id}`} className="admin-item-row">
                    <div>
                      <p className="admin-item-row__title">{item.title}</p>
                      <div className="admin-item-row__sub">
                        {item._section} · {item.category} · {formatDisplayDate(item.publishedAt)}
                      </div>
                    </div>
                    <span className={`badge ${item.active ? 'badge--featured' : 'badge--category'}`}>
                      {item.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
