import { useState } from 'react';
import { X } from 'lucide-react';
import { getTodayIsoDate } from '../../utils/dateUtils.js';
import { validateResourceInput } from '../../utils/validation.js';
import { PLACEHOLDER_IMAGE } from '../../utils/constants.js';
import ImageUploader from '../components/ImageUploader.jsx';

export default function ResourceForm({
  section,
  categories,
  initialItem = null,
  existingIds = [],
  existingPendingImage = null,
  onSave,
  onCancel,
}) {
  const isShopping = section === 'shopping';
  const isEdit = Boolean(initialItem);

  const generateNextId = () => {
    const prefix = isShopping ? 'shop' : 'edu';
    let num = existingIds.length + 1;
    let candidate = `${prefix}-${String(num).padStart(3, '0')}`;
    while (existingIds.includes(candidate)) {
      num += 1;
      candidate = `${prefix}-${String(num).padStart(3, '0')}`;
    }
    return candidate;
  };

  const [form, setForm] = useState({
    id: initialItem?.id || generateNextId(),
    title: initialItem?.title || '',
    description: initialItem?.description || '',
    url: initialItem?.url || '',
    category: initialItem?.category || categories[0] || '',
    publishedAt: initialItem?.publishedAt || getTodayIsoDate(),
    order: initialItem?.order || 1,
    active: initialItem?.active ?? true,
    featured: initialItem?.featured ?? false,
    image: initialItem?.image || PLACEHOLDER_IMAGE,
    priceLabel: initialItem?.priceLabel || '',
    affiliateDisclosure: initialItem?.affiliateDisclosure ?? false,
  });

  const [stagedImage, setStagedImage] = useState(existingPendingImage);
  const [errors, setErrors] = useState({});
  const [isDirty, setIsDirty] = useState(false);

  const updateField = (key, value) => {
    setIsDirty(true);
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleClose = () => {
    if (isDirty && !window.confirm('You have unsaved form changes. Discard them?')) {
      return;
    }
    onCancel();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const check = validateResourceInput(form, {
      isShopping,
      validCategories: categories,
    });
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    const cleanItem = {
      id: form.id,
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      image: form.image || PLACEHOLDER_IMAGE,
      url: form.url.trim(),
      publishedAt: form.publishedAt,
      featured: Boolean(form.featured),
      active: Boolean(form.active),
      order: Number(form.order),
    };

    if (isShopping) {
      cleanItem.priceLabel = form.priceLabel.trim();
      cleanItem.affiliateDisclosure = Boolean(form.affiliateDisclosure);
    }

    onSave(cleanItem, stagedImage);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="resource-form-title">
      <div className="modal-card">
        <div className="modal-head">
          <h2 id="resource-form-title" className="modal-head__title">
            {isEdit ? 'Edit' : 'Add'} {isShopping ? 'Shopping Product' : 'Education Resource'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={handleClose}
            aria-label="Close form"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="form-grid" noValidate>
          <div className="form-field">
            <label htmlFor="res-title">Title *</label>
            <input
              id="res-title"
              type="text"
              className="admin-input"
              maxLength={200}
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              aria-invalid={Boolean(errors.title)}
            />
            {errors.title && <p className="form-error">{errors.title}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="res-desc">Description * (max 500 chars)</label>
            <textarea
              id="res-desc"
              className="admin-textarea"
              maxLength={500}
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              aria-invalid={Boolean(errors.description)}
            />
            {errors.description && <p className="form-error">{errors.description}</p>}
          </div>

          <div className="form-field">
            <label htmlFor="res-url">Destination URL * (https:// or http://)</label>
            <input
              id="res-url"
              type="url"
              className="admin-input"
              placeholder="https://example.com"
              value={form.url}
              onChange={(e) => updateField('url', e.target.value)}
              aria-invalid={Boolean(errors.url)}
            />
            {errors.url && <p className="form-error">{errors.url}</p>}
          </div>

          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="res-cat">Category *</label>
              <select
                id="res-cat"
                className="admin-select"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
              {errors.category && <p className="form-error">{errors.category}</p>}
            </div>

            <div className="form-field">
              <label htmlFor="res-date">Published Date *</label>
              <input
                id="res-date"
                type="date"
                className="admin-input"
                value={form.publishedAt}
                onChange={(e) => updateField('publishedAt', e.target.value)}
              />
              {errors.publishedAt && <p className="form-error">{errors.publishedAt}</p>}
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-field">
              <label htmlFor="res-order">Display Order *</label>
              <input
                id="res-order"
                type="number"
                min={1}
                className="admin-input"
                value={form.order}
                onChange={(e) => updateField('order', e.target.value)}
              />
              {errors.order && <p className="form-error">{errors.order}</p>}
            </div>

            {isShopping && (
              <div className="form-field">
                <label htmlFor="res-price">Optional Price Label</label>
                <input
                  id="res-price"
                  type="text"
                  maxLength={40}
                  placeholder="Leave blank if omitted"
                  className="admin-input"
                  value={form.priceLabel}
                  onChange={(e) => updateField('priceLabel', e.target.value)}
                />
                {errors.priceLabel && <p className="form-error">{errors.priceLabel}</p>}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '18px' }}>
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => updateField('active', e.target.checked)}
              />
              Active (visible publicly)
            </label>

            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => updateField('featured', e.target.checked)}
              />
              Featured
            </label>

            {isShopping && (
              <label className="form-checkbox">
                <input
                  type="checkbox"
                  checked={form.affiliateDisclosure}
                  onChange={(e) => updateField('affiliateDisclosure', e.target.checked)}
                />
                Show Affiliate Link Disclosure
              </label>
            )}
          </div>

          <ImageUploader
            section={section}
            itemId={form.id}
            titleHint={form.title}
            currentImagePath={form.image}
            pendingImage={stagedImage}
            onSelectImage={(targetPath, imgData) => {
              setIsDirty(true);
              setForm((prev) => ({ ...prev, image: targetPath }));
              setStagedImage(imgData);
            }}
            onClearImage={() => {
              setIsDirty(true);
              setForm((prev) => ({ ...prev, image: PLACEHOLDER_IMAGE }));
              setStagedImage(null);
            }}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '8px' }}>
            <button type="button" className="btn btn-secondary" onClick={handleClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              Save Draft
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
