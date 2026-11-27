export default function CategoryFilter({ categories = [], selected, onSelect }) {
  const allCategories = ['All', ...categories];

  return (
    <div className="category-strip" role="group" aria-label="Filter by category">
      {allCategories.map((category) => {
        const isActive = selected === category;
        return (
          <button
            key={category}
            type="button"
            className={`category-pill${isActive ? ' category-pill--active' : ''}`}
            onClick={() => onSelect(category)}
            aria-pressed={isActive}
          >
            {category}
          </button>
        );
      })}
    </div>
  );
}
