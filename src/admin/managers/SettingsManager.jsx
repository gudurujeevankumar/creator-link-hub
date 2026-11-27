import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useAdminDraft } from '../../context/AdminDraftContext.jsx';
import { isValidHttpUrl } from '../../utils/validation.js';

export default function SettingsManager() {
  const { draft, updateSettings } = useAdminDraft();
  const [profile, setProfile] = useState(draft.settings.profile);
  const [socialLinks, setSocialLinks] = useState(draft.settings.socialLinks);
  const [errors, setErrors] = useState({});
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    setProfile(draft.settings.profile);
    setSocialLinks(draft.settings.socialLinks);
  }, [draft.settings]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};

    if (!String(profile.tagline || '').trim()) {
      nextErrors.tagline = 'Tagline is required.';
    }
    if (!String(profile.description || '').trim()) {
      nextErrors.description = 'Profile description is required.';
    }

    ['youtube', 'instagram', 'github', 'linkedin', 'portfolio'].forEach((key) => {
      const val = String(socialLinks[key] || '').trim();
      if (val && !isValidHttpUrl(val)) {
        nextErrors[key] = 'Must be a valid http:// or https:// URL.';
      }
    });

    const emailVal = String(socialLinks.email || '').trim();
    if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      nextErrors.email = 'Must be a valid email address.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSavedMsg('');
      return;
    }

    setErrors({});
    updateSettings({ profile, socialLinks });
    setSavedMsg('Settings staged in draft. Click "Publish Batch" above to commit.');
  };

  return (
    <div>
      <div className="admin-page-head">
        <h1 className="admin-page-head__title">Profile &amp; Social Settings</h1>
      </div>

      <form className="admin-panel form-grid" onSubmit={handleSubmit} noValidate>
        <h2 style={{ margin: 0, fontSize: '1.0625rem' }}>Public Creator Profile</h2>

        <div className="form-row-2">
          <div className="form-field">
            <label htmlFor="set-identity">Creator Identity</label>
            <input
              id="set-identity"
              type="text"
              className="admin-input"
              value={profile.identity || ''}
              onChange={(e) => setProfile({ ...profile, identity: e.target.value })}
            />
          </div>
          <div className="form-field">
            <label htmlFor="set-tagline">Tagline *</label>
            <input
              id="set-tagline"
              type="text"
              className="admin-input"
              value={profile.tagline || ''}
              onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
            />
            {errors.tagline && <p className="form-error">{errors.tagline}</p>}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="set-desc">Homepage Description *</label>
          <textarea
            id="set-desc"
            className="admin-textarea"
            value={profile.description || ''}
            onChange={(e) => setProfile({ ...profile, description: e.target.value })}
          />
          {errors.description && <p className="form-error">{errors.description}</p>}
        </div>

        <h2 style={{ margin: '8px 0 0', fontSize: '1.0625rem' }}>Social Links</h2>

        <div className="form-row-2">
          {[
            ['youtube', 'YouTube URL'],
            ['instagram', 'Instagram URL'],
            ['github', 'GitHub URL'],
            ['linkedin', 'LinkedIn URL'],
            ['portfolio', 'Portfolio URL'],
            ['email', 'Contact Email'],
          ].map(([key, label]) => (
            <div key={key} className="form-field">
              <label htmlFor={`set-${key}`}>{label}</label>
              <input
                id={`set-${key}`}
                type={key === 'email' ? 'email' : 'url'}
                className="admin-input"
                value={socialLinks[key] || ''}
                onChange={(e) => setSocialLinks({ ...socialLinks, [key]: e.target.value })}
              />
              {errors[key] && <p className="form-error">{errors[key]}</p>}
            </div>
          ))}
        </div>

        {savedMsg && (
          <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--status-published)' }}>
            {savedMsg}
          </p>
        )}

        <div>
          <button type="submit" className="btn btn-primary">
            <Save size={16} aria-hidden="true" />
            Save Settings to Draft
          </button>
        </div>
      </form>
    </div>
  );
}
