import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShoppingBag } from 'lucide-react';
import Footer from '../../components/Footer/Footer.jsx';
import SearchBar from '../../components/SearchBar/SearchBar.jsx';
import ProductCard from '../../components/ProductCard/ProductCard.jsx';
import ThemeToggle from '../../components/ThemeToggle/ThemeToggle.jsx';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { filterAndSortItems, loadShoppingData } from '../../services/contentService.js';

export function ShopContent({ overrideData = null, isPreview = false }) {
  usePageMeta(
    'Shopping & Recommendations | Jeevan',
    'Direct links to gadgets, creator equipment, books and useful products.'
  );

  const [products, setProducts] = useState(overrideData?.products || []);
  const [loading, setLoading] = useState(!overrideData);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (overrideData) {
      setProducts(overrideData.products || []);
      setLoading(false);
      return;
    }

    let cancelled = false;
    loadShoppingData()
      .then((result) => {
        if (!cancelled) setProducts(result.products);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [overrideData]);

  const visibleProducts = useMemo(
    () =>
      filterAndSortItems(products, {
        search,
        category: 'All',
        activeOnly: true,
      }),
    [products, search]
  );

  return (
    <div className="public-shell">
      <main className="public-main public-main--subpage">
        {!isPreview && (
          <div className="subpage-bar">
            <Link to="/" className="back-link">
              <ArrowLeft size={18} aria-hidden="true" />
              <span>Jeevan</span>
            </Link>
            <ThemeToggle />
          </div>
        )}

        <div className="page-intro">
          <h1 className="page-intro__title">Shopping &amp; Recommendations</h1>
          <p className="page-intro__meta">
            Gadgets, creator equipment, books and useful products.
          </p>
        </div>

        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search products..."
        />

        {loading ? (
          <div className="state-box">
            <p className="state-box__desc" style={{ margin: 0 }}>
              Loading recommendations...
            </p>
          </div>
        ) : error ? (
          <div className="state-box">
            <p className="state-box__title">Unable to load products</p>
            <p className="state-box__desc" style={{ marginBottom: 0 }}>
              {error}
            </p>
          </div>
        ) : visibleProducts.length === 0 ? (
          <div className="state-box">
            <ShoppingBag size={26} color="var(--text-muted)" aria-hidden="true" />
            <p className="state-box__title">
              {search.trim() ? 'No matching products found' : 'No shopping recommendations published yet'}
            </p>
            <p className="state-box__desc" style={{ marginBottom: search.trim() ? '16px' : 0 }}>
              {search.trim()
                ? 'Try a different keyword or clear the search.'
                : 'Recommended gear, books, and tools will appear right here.'}
            </p>
            {search.trim() && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSearch('')}
              >
                Clear search
              </button>
            )}
          </div>
        ) : (
          <div className="link-list">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function Shop() {
  return <ShopContent />;
}
