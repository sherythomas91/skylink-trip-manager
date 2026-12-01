import { useState } from 'react';
import { Link, Outlet } from 'react-router-dom';
import { Brand } from '../common/Brand';
import { MainNav } from '../navigation/MainNav';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { ROLE_LABELS, nameOf } from '../../features/auth/services/roles';

export function AppShell() {
  const { user, role, homePath } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="shell">
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <header className="shell__header">
        <Link to={homePath} className="shell__brand" aria-label="SkyLink Trip Manager home">
          <Brand />
        </Link>
        <button
          type="button"
          className="shell__menu-toggle button button--secondary"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? 'Close menu' : 'Menu'}
        </button>
        <div className="shell__user" aria-label="Signed-in user">
          {user && <span className="shell__user-name">{nameOf(user)}</span>}
          {role ? (
            <span className="badge">{ROLE_LABELS[role]}</span>
          ) : (
            <span className="badge badge--warning">No role</span>
          )}
        </div>
        <div className={menuOpen ? 'shell__nav shell__nav--open' : 'shell__nav'}>
          <MainNav id="primary-navigation" onNavigate={() => setMenuOpen(false)} />
        </div>
      </header>
      <main id="main-content" className="shell__main" tabIndex={-1}>
        <Outlet />
      </main>
      <footer className="shell__footer">SkyLink Trip Manager · Milestone 1</footer>
    </div>
  );
}
