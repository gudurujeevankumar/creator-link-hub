import { useMemo, useState } from 'react';
import { Edit3, Eye, EyeOff, Plus, Star, Trash2 } from 'lucide-react';
import { useAdminDraft } from '../../context/AdminDraftContext.jsx';
import { filterAndSortItems } from '../../services/contentService.js';
import { PLACEHOLDER_IMAGE } from '../../utils/constants.js';
import ResourceForm from '../forms/ResourceForm.jsx';

export default function ResourceManager({ section }) {
  const isShopping = section === 'shopping';
  const {
    draft,
    pendingImages,
    saveEducationItem,
    deleteEducationItem,
    saveShoppingItem,
    deleteShoppingItem,
  } = useAdminDraft();

  const items = isShopping ? draft.shopping.products : draft.education.resources;
  const categories = isShopping ? draft.shopping.categories : draft.education.categories;
  const saveItem = isShopping ? saveShoppingItem : saveEducationItem;
  const deleteItem = isShopping ? deleteShoppingItem : deleteEducationItem;

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [editingItem, setEditingItem] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const filteredItems = useMemo(
    () =>
      filterAndSortItems(items, {
        search,
        category: categoryFilter,
        activeOnly: false,
      }),
    [items, search, categoryFilter]
  );

  const handleToggle = (item, field) => {
    saveItem({ ...item, [field]: !item[field] });
  };

  const handleDelete = (item) => {
    if (window.confirm(`Delete "${item.title}" from draft?`)) {
      deleteItem(item.id);
    }
  };

  return (
    <div>
      <div className="admin-page-head">
        <h1 className="admin-page-head__title">
          {isShopping ? 'Shopping Management' : 'Education Management'}
        </h1>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setEditingItem(null);
            setShowForm(true);
          }}
        >
          <Plus size={17} aria-hidden="true" />
          Add {isShopping ? 'Product' : 'Resource'}
        </button>
      </div>

      <div className="admin-panel">
        <div className="admin-toolbar">
          <input
            type="search"
            className="admin-input"
            style={{ flex: '1 1 220px' }}
            placeholder={`Search ${isShopping ? 'products' : 'resources'}...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search items"
          />

          <select
            className="admin-select"
            style={{ flex: '0 1 220px' }}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {filteredItems.length === 0 ? (
          <div className="state-box">
            <p className="state-box__title">
              No {isShopping ? 'products' : 'resources'} found
            </p>
            <p className="state-box__desc" style={{ marginBottom: 0 }}>
              Click &ldquo;Add {isShopping ? 'Product' : 'Resource'}&rdquo; to stage a new entry in your draft.
            </p>
          </div>
        ) : (
          <div className="admin-table-list">
            {filteredItems.map((item) => {
              const thumbSrc = pendingImages[item.image]?.previewUrl || item.image || PLACEHOLDER_IMAGE;
              return (
                <div key={item.id} className="admin-item-row">
                  <div className="admin-item-row__main">
                    <img
                      src={thumbSrc}
                      alt=""
                      className="admin-item-row__thumb"
                      onError={(e) => {
                        e.currentTarget.src = PLACEHOLDER_IMAGE;
                      }}
                    />
                    <div style={{ minWidth: 0 }}>
                      <p className="admin-item-row__title">{item.title}</p>
                      <div className="admin-item-row__sub">
                        {item.category} · {item.publishedAt} · Order {item.order}
                        {!item.active && ' · Inactive'}
                        {item.featured && ' · Featured'}
                      </div>
                    </div>
                  </div>

                  <div className="admin-item-row__actions">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleToggle(item, 'active')}
                      title={item.active ? 'Deactivate' : 'Activate'}
                    >
                      {item.active ? <Eye size={14} /> : <EyeOff size={14} />}
                      {item.active ? 'Active' : 'Hidden'}
                    </button>

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => handleToggle(item, 'featured')}
                      title="Toggle featured"
                    >
                      <Star
                        size={14}
                        fill={item.featured ? 'var(--accent-primary)' : 'none'}
                        color={item.featured ? 'var(--accent-primary)' : 'currentColor'}
                      />
                    </button>

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setEditingItem(item);
                        setShowForm(true);
                      }}
                      aria-label={`Edit ${item.title}`}
                    >
                      <Edit3 size={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDelete(item)}
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showForm && (
        <ResourceForm
          section={section}
          categories={categories}
          initialItem={editingItem}
          existingIds={items.map((i) => i.id)}
          existingPendingImage={editingItem ? pendingImages[editingItem.image] || null : null}
          onSave={(savedItem, imageData) => {
            saveItem(savedItem, imageData);
            setShowForm(false);
            setEditingItem(null);
          }}
          onCancel={() => {
            setShowForm(false);
            setEditingItem(null);
          }}
        />
      )}
    </div>
  );
}
