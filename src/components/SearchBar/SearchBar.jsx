import { Search, X } from 'lucide-react';

export default function SearchBar({ value, onChange, placeholder = 'Search resources...' }) {
  return (
    <div className="search-bar">
      <Search size={18} className="search-bar__icon" aria-hidden="true" />
      <label htmlFor="resource-search" className="sr-only">
        {placeholder}
      </label>
      <input
        id="resource-search"
        type="search"
        className="search-bar__input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete="off"
      />
      {value && (
        <button
          type="button"
          className="search-bar__clear"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
