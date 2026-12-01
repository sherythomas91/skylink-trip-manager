import { NavLink } from 'react-router-dom';
import { useAuth } from '../../features/auth/hooks/useAuth';
import { NAV_ITEMS } from './navItems';

export function MainNav({ id, onNavigate }: { id: string; onNavigate?: () => void }) {
  const { role, signOut } = useAuth();
  const items = role ? NAV_ITEMS[role] : [];
  return (
    <nav id={id} className="main-nav" aria-label="Main">
      <ul className="main-nav__list">
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              end={item.end}
              className="main-nav__link"
              onClick={onNavigate}
            >
              {item.label}
            </NavLink>
          </li>
        ))}
        <li className="main-nav__signout">
          <button type="button" className="button button--secondary" onClick={() => void signOut()}>
            Sign Out
          </button>
        </li>
      </ul>
    </nav>
  );
}
