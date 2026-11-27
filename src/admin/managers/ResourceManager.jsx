import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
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
    reorderSectionItems,
  } = useAdminDraft();

  const items = isShopping ? draft.shopping.products : draft.education.resources;
  const categories = isShopping ? draft.shopping.categories : draft.education.categories;
  const saveItem = isShopping ? saveShoppingItem : saveEducationItem;
  const deleteItem = isShopping ? deleteShoppingItem : deleteEducationItem;

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [editingItem, setEditingItem] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverId, setDragOverId] = useState(null);

  const isFiltered = search.trim() !== '' || categoryFilter !== 'All';

  const filteredItems = useMemo(
    () =>
      filterAndSortItems(items, {
        search,
        category: categoryFilter,
        activeOnly: false,
      }),
    [items, search, categoryFilter]
  );

  const moveByOffset = (index, offset) => {
    if (isFiltered) return;
    const targetIndex = index + offset;
    if (targetIndex < 0 || targetIndex >= filteredItems.length) return;
    const ids = filteredItems.map((i) => i.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(targetIndex, 0, moved);
    reorderSectionItems(section, ids);
  };

  const handleDropOn = (targetId) => {
    if (isFiltered || !draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const ids = filteredItems.map((i) => i.id);
    const fromIdx = ids.indexOf(draggedId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx >= 0 && toIdx >= 0) {
      const [moved] = ids.splice(fromIdx, 1);
      ids.splice(toIdx, 0, moved);
      reorderSectionItems(section, ids);
    }
    setDraggedId(null);
    setDragOverId(null);
  };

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
            {filteredItems.map((item, idx) => {
              const thumbSrc = pendingImages[item.image]?.previewUrl || item.image || PLACEHOLDER_IMAGE;
              const isDragging = draggedId === item.id;
              const isDragOver = dragOverId === item.id && draggedId !== item.id;
              return (
                <div
                  key={item.id}
                  className={`admin-item-row${isDragging ? ' admin-item-row--dragging' : ''}${isDragOver ? ' admin-item-row--drag-over' : ''}`}
                  draggable={!isFiltered}
                  onDragStart={(e) => {
                    setDraggedId(item.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    if (isFiltered) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = 'move';
                    if (dragOverId !== item.id) setDragOverId(item.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverId === item.id) setDragOverId(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDropOn(item.id);
                  }}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                >
                  <div className="admin-item-row__main">
                    <span
                      className={`drag-handle${isFiltered ? ' drag-handle--disabled' : ''}`}
                      title={isFiltered ? 'Clear search/filter to reorder' : 'Drag to reorder'}
                      aria-hidden="true"
                    >
                      <GripVertical size={16} />
                    </span>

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
                      disabled={isFiltered || idx === 0}
                      onClick={() => moveByOffset(idx, -1)}
                      title={isFiltered ? 'Clear search/filter to reorder' : 'Move up'}
                      aria-label={`Move ${item.title} up`}
                    >
                      <ArrowUp size={14} />
                    </button>

                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={isFiltered || idx === filteredItems.length - 1}
                      onClick={() => moveByOffset(idx, 1)}
                      title={isFiltered ? 'Clear search/filter to reorder' : 'Move down'}
                      aria-label={`Move ${item.title} down`}
                    >
                      <ArrowDown size={14} />
                    </button>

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
