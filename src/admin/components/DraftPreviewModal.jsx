import { useMemo, useState } from 'react';
import { Eye, X } from 'lucide-react';
import { HomeContent } from '../../pages/Home/Home.jsx';
import { EducationContent } from '../../pages/Education/Education.jsx';
import { ShopContent } from '../../pages/Shop/Shop.jsx';
import { useAdminDraft } from '../../context/AdminDraftContext.jsx';

export default function DraftPreviewModal({ onClose }) {
  const { draft, pendingImages } = useAdminDraft();
  const [tab, setTab] = useState('home');

  // Resolve any staged local image preview URLs only inside this private preview modal
  const previewEducation = useMemo(() => {
    const resources = draft.education.resources.map((item) => ({
      ...item,
      image: pendingImages[item.image]?.previewUrl || item.image,
    }));
    return { ...draft.education, resources };
  }, [draft.education, pendingImages]);

  const previewShopping = useMemo(() => {
    const products = draft.shopping.products.map((item) => ({
      ...item,
      image: pendingImages[item.image]?.previewUrl || item.image,
    }));
    return { ...draft.shopping, products };
  }, [draft.shopping, pendingImages]);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Draft Preview">
      <div className="modal-card" style={{ maxWidth: '720px', padding: 0 }}>
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 10,
            background: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border-hairline)',
            padding: '12px 16px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="status-pill status-pill--draft">
              <Eye size={13} aria-hidden="true" />
              DRAFT PREVIEW (Private)
            </span>
          </div>

          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              type="button"
              className={`btn btn-sm ${tab === 'home' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab('home')}
            >
              Home
            </button>
            <button
              type="button"
              className={`btn btn-sm ${tab === 'education' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab('education')}
            >
              Education
            </button>
            <button
              type="button"
              className={`btn btn-sm ${tab === 'shop' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setTab('shop')}
            >
              Shopping
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onClose}
              aria-label="Close preview"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        <div style={{ background: 'var(--bg-canvas)' }}>
          {tab === 'home' && (
            <HomeContent
              overrideSettings={draft.settings}
              overrideEducation={previewEducation.resources}
              overrideShopping={previewShopping.products}
              isPreview
            />
          )}
          {tab === 'education' && (
            <EducationContent overrideData={previewEducation} isPreview />
          )}
          {tab === 'shop' && (
            <ShopContent overrideData={previewShopping} isPreview />
          )}
        </div>
      </div>
    </div>
  );
}
