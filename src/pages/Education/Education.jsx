import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen } from 'lucide-react';
import Footer from '../../components/Footer/Footer.jsx';
import SearchBar from '../../components/SearchBar/SearchBar.jsx';
import ResourceCard from '../../components/ResourceCard/ResourceCard.jsx';
import ThemeToggle from '../../components/ThemeToggle/ThemeToggle.jsx';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { filterAndSortItems, loadEducationData } from '../../services/contentService.js';

export function EducationContent({ overrideData = null, isPreview = false }) {
  usePageMeta(
    'Education & Learning | JEEVAN',
    'Direct links to DSA, React, JavaScript, System Design, AI tools and learning resources.'
  );

  const [resources, setResources] = useState(overrideData?.resources || []);
  const [loading, setLoading] = useState(!overrideData);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (overrideData) {
      setResources(overrideData.resources || []);
      setLoading(false);
      return;
    }

    let cancelled = false;
    loadEducationData()
      .then((result) => {
        if (!cancelled) setResources(result.resources);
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

  const visibleResources = useMemo(
    () =>
      filterAndSortItems(resources, {
        search,
        category: 'All',
        activeOnly: true,
      }),
    [resources, search]
  );

  return (
    <div className="public-shell">
      <main className="public-main public-main--subpage">
        {!isPreview && (
          <div className="subpage-bar">
            <Link to="/" className="back-link">
              <ArrowLeft size={18} aria-hidden="true" />
              <span>JEEVAN</span>
            </Link>
            <ThemeToggle />
          </div>
        )}

        <div className="page-intro">
          <h1 className="page-intro__title">Education &amp; Learning</h1>
          <p className="page-intro__meta">
            DSA, React, JavaScript, System Design, AI tools and learning resources.
          </p>
        </div>

        <SearchBar
          value={search}
          onChange={setSearch}
          placeholder="Search resources..."
        />

        {loading ? (
          <div className="state-box">
            <p className="state-box__desc" style={{ margin: 0 }}>
              Loading resources...
            </p>
          </div>
        ) : error ? (
          <div className="state-box">
            <p className="state-box__title">Unable to load resources</p>
            <p className="state-box__desc" style={{ marginBottom: 0 }}>
              {error}
            </p>
          </div>
        ) : visibleResources.length === 0 ? (
          <div className="state-box">
            <BookOpen size={26} color="var(--text-muted)" aria-hidden="true" />
            <p className="state-box__title">
              {search.trim() ? 'No matching resources found' : 'No education links published yet'}
            </p>
            <p className="state-box__desc" style={{ marginBottom: search.trim() ? '16px' : 0 }}>
              {search.trim()
                ? 'Try a different keyword or clear the search.'
                : 'Educational links from upcoming videos will appear right here.'}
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
            {visibleResources.map((resource) => (
              <ResourceCard key={resource.id} resource={resource} />
            ))}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}

export default function Education() {
  return <EducationContent />;
}
