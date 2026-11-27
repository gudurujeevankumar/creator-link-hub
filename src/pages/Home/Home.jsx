import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, ShoppingBag } from 'lucide-react';
import Footer from '../../components/Footer/Footer.jsx';
import SocialLinks from '../../components/SocialLinks/SocialLinks.jsx';
import ThemeToggle from '../../components/ThemeToggle/ThemeToggle.jsx';
import { usePageMeta } from '../../hooks/usePageMeta.js';
import { loadSettingsData } from '../../services/contentService.js';
import { CREATOR_PROFILE, SOCIAL_LINKS } from '../../config/socialLinks.js';

export function HomeContent({ overrideSettings = null, isPreview = false }) {
  usePageMeta(
    'JEEVAN — Telugu-first AI & Coding',
    'Learn with Joy. Build with Curiosity. Educational resources and curated recommendations by JEEVAN.'
  );

  const [settings, setSettings] = useState(
    overrideSettings || { profile: CREATOR_PROFILE, socialLinks: SOCIAL_LINKS }
  );

  useEffect(() => {
    if (overrideSettings) {
      setSettings(overrideSettings);
      return;
    }

    let cancelled = false;
    loadSettingsData().then((loaded) => {
      if (!cancelled) setSettings(loaded);
    });
    return () => {
      cancelled = true;
    };
  }, [overrideSettings]);

  const { profile, socialLinks } = settings;

  return (
    <div className="public-shell">
      <main className="public-main">
        {!isPreview && (
          <div className="home-top-bar">
            <ThemeToggle />
          </div>
        )}
        {/* Creator Profile */}
        <section className="bio-profile" aria-label="Creator profile">
          <img
            src={CREATOR_PROFILE.avatar}
            alt={CREATOR_PROFILE.avatarAlt}
            className="bio-profile__avatar"
            width="88"
            height="88"
          />
          <h1 className="bio-profile__name">{profile.brand}</h1>
          <span className="bio-profile__identity">{profile.identity}</span>
          <p className="bio-profile__tagline">{profile.tagline}</p>
          <p className="bio-profile__desc">{profile.description}</p>
          <SocialLinks links={socialLinks} />
        </section>

        {/* Two Prominent Links */}
        <nav className="bio-hub-stack" aria-label="Primary links">
          <Link to={isPreview ? '#' : '/education'} className="bio-hub-card">
            <div className="bio-hub-card__left">
              <div className="bio-hub-card__icon" aria-hidden="true">
                <BookOpen size={22} />
              </div>
              <div>
                <h2 className="bio-hub-card__title">Education &amp; Learning</h2>
                <p className="bio-hub-card__subtitle">
                  DSA, React, JavaScript, System Design, AI tools and learning resources.
                </p>
              </div>
            </div>
            <ArrowRight size={20} className="bio-hub-card__arrow" aria-hidden="true" />
          </Link>

          <Link to={isPreview ? '#' : '/shop'} className="bio-hub-card">
            <div className="bio-hub-card__left">
              <div className="bio-hub-card__icon" aria-hidden="true">
                <ShoppingBag size={22} />
              </div>
              <div>
                <h2 className="bio-hub-card__title">Shopping &amp; Recommendations</h2>
                <p className="bio-hub-card__subtitle">
                  Gadgets, creator equipment, books and useful products.
                </p>
              </div>
            </div>
            <ArrowRight size={20} className="bio-hub-card__arrow" aria-hidden="true" />
          </Link>
        </nav>
      </main>

      <Footer />
    </div>
  );
}

export default function Home() {
  return <HomeContent />;
}
