import { NavLink } from 'react-router-dom';

export default function Header() {
  return (
    <header className="site-header">
      <div className="site-header__inner">
        <NavLink to="/" className="brand-mark" aria-label="JEEVAN Creator Link Hub Home">
          <span className="brand-mark__badge" aria-hidden="true">J</span>
          <span>JEEVAN</span>
        </NavLink>

        <nav className="site-nav" aria-label="Main navigation">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `site-nav__link${isActive ? ' site-nav__link--active' : ''}`
            }
          >
            Home
          </NavLink>
          <NavLink
            to="/education"
            className={({ isActive }) =>
              `site-nav__link${isActive ? ' site-nav__link--active' : ''}`
            }
          >
            Education
          </NavLink>
          <NavLink
            to="/shop"
            className={({ isActive }) =>
              `site-nav__link${isActive ? ' site-nav__link--active' : ''}`
            }
          >
            Shopping
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
