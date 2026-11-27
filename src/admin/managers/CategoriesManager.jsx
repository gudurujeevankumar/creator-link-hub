import { useState } from 'react';
import { Edit2, Plus, Trash2 } from 'lucide-react';
import { useAdminDraft } from '../../context/AdminDraftContext.jsx';

function CategorySection({ title, sectionKey, categories, items, onUpdate }) {
  const [newName, setNewName] = useState('');
  const [error, setError] = useState(null);

  const countUsage = (cat) => items.filter((item) => item.category === cat).length;

  const handleAdd = (e) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) {
      setError('Category name cannot be empty.');
      return;
    }
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setError('A category with this name already exists.');
      return;
    }
    setError(null);
    onUpdate(sectionKey, [...categories, trimmed]);
    setNewName('');
  };

  const handleRename = (oldName) => {
    const next = window.prompt(`Rename "${oldName}" to:`, oldName);
    if (!next) return;
    const trimmed = next.trim();
    if (!trimmed || trimmed === oldName) return;
    if (categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setError(`Cannot rename: "${trimmed}" already exists.`);
      return;
    }
    setError(null);
    const updatedList = categories.map((c) => (c === oldName ? trimmed : c));
    onUpdate(sectionKey, updatedList, { from: oldName, to: trimmed });
  };

  const handleDelete = (cat) => {
    const usedBy = countUsage(cat);
    if (usedBy > 0) {
      setError(
        `Cannot delete "${cat}" because ${usedBy} ${usedBy === 1 ? 'item is' : 'items are'} still assigned to it. Reassign those items first.`
      );
      return;
    }
    setError(null);
    onUpdate(
      sectionKey,
      categories.filter((c) => c !== cat)
    );
  };

  return (
    <div className="admin-panel">
      <h2 style={{ marginTop: 0, fontSize: '1.0625rem' }}>{title}</h2>

      <form onSubmit={handleAdd} style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
        <input
          type="text"
          className="admin-input"
          placeholder="New category name..."
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          aria-label={`Add ${title}`}
        />
        <button type="submit" className="btn btn-primary">
          <Plus size={16} aria-hidden="true" />
          Add
        </button>
      </form>

      {error && (
        <p className="form-error" role="alert" style={{ marginBottom: '12px' }}>
          {error}
        </p>
      )}

      <div className="admin-table-list">
        {categories.map((cat) => {
          const used = countUsage(cat);
          return (
            <div key={cat} className="admin-item-row">
              <div>
                <strong>{cat}</strong>{' '}
                <span className="admin-item-row__sub">
                  ({used} {used === 1 ? 'item' : 'items'})
                </span>
              </div>
              <div className="admin-item-row__actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleRename(cat)}
                >
                  <Edit2 size={14} />
                  Rename
                </button>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => handleDelete(cat)}
                  aria-label={`Delete ${cat}`}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function CategoriesManager() {
  const { draft, updateCategories } = useAdminDraft();

  return (
    <div>
      <div className="admin-page-head">
        <h1 className="admin-page-head__title">Categories Manager</h1>
      </div>

      <CategorySection
        title="Education Categories"
        sectionKey="education"
        categories={draft.education.categories}
        items={draft.education.resources}
        onUpdate={updateCategories}
      />

      <CategorySection
        title="Shopping Categories"
        sectionKey="shopping"
        categories={draft.shopping.categories}
        items={draft.shopping.products}
        onUpdate={updateCategories}
      />
    </div>
  );
}
