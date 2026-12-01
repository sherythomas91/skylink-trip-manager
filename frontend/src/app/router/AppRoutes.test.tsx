import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as authService from '../../features/auth/services/authService';
import { authed, noRoleUser, opsAgent, passenger, renderApp } from '../../test/renderWithApp';

vi.mock('../../features/auth/services/authService', async () => (await import('../../test/mockAuthService')).authServiceMock());
const svc = vi.mocked(authService);

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ subject: 's', authorities: ['ROLE_X'] }) }),
  );
});
afterEach(() => vi.unstubAllGlobals());

const unauth = { status: 'UNAUTHENTICATED', user: null, error: null } as const;

describe('login page', () => {
  it('shows branding and a Sign In button, and no password field', () => {
    renderApp('/login', unauth);
    expect(screen.getByRole('heading', { name: 'SkyLink Trip Manager' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    expect(document.querySelector('input')).toBeNull();
  });

  it('redirects to Keycloak and shows a loading state', async () => {
    svc.login.mockReturnValue(new Promise(() => {})); // never resolves: browser is navigating away
    renderApp('/login', unauth);
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(svc.login).toHaveBeenCalledOnce();
    const busy = screen.getByRole('button', { name: /redirecting/i });
    expect(busy).toBeDisabled();
  });

  it('shows a meaningful error', () => {
    renderApp('/login', { status: 'AUTHENTICATION_ERROR', user: null, error: 'We could not reach the sign-in service.' });
    expect(screen.getByRole('alert')).toHaveTextContent('could not reach the sign-in service');
    expect(screen.getByRole('button', { name: 'Sign In' })).toBeEnabled();
  });

  it('shows an error if the redirect cannot start', async () => {
    svc.login.mockRejectedValue(new Error('boom'));
    const { store } = renderApp('/login', unauth);
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(store.getState().auth.status).toBe('AUTHENTICATION_ERROR');
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not start sign-in/);
  });

  it('remembers the requested protected path for the post-login redirect', async () => {
    svc.login.mockReturnValue(new Promise(() => {}));
    renderApp('/passenger/trips', unauth);
    expect(await screen.findByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(svc.login).toHaveBeenCalledWith('/passenger/trips');
  });

  it('sends an already-authenticated user to their dashboard', () => {
    renderApp('/login', authed(opsAgent));
    expect(screen.getByRole('heading', { name: 'Operations Dashboard' })).toBeInTheDocument();
  });
});

describe('initialization (AC-11)', () => {
  it.each(['/passenger', '/ops', '/passenger/trips', '/', '/login'])(
    'shows no protected content or login form while INITIALIZING at %s',
    (path) => {
      renderApp(path, { status: 'INITIALIZING', user: null, error: null });
      expect(screen.getByRole('status')).toHaveTextContent('Checking your session');
      expect(screen.queryByRole('navigation')).toBeNull();
      expect(screen.queryByRole('heading')).toBeNull();
      expect(screen.queryByRole('button')).toBeNull();
    },
  );
});

describe('protected routes', () => {
  it.each(['/passenger', '/passenger/trips', '/ops', '/ops/flights', '/unauthorized'])(
    'redirects unauthenticated users from %s to login (AC-03)',
    (path) => {
      renderApp(path, unauth);
      expect(screen.getByRole('button', { name: 'Sign In' })).toBeInTheDocument();
      expect(screen.queryByRole('navigation')).toBeNull();
    },
  );

  it('shows Unauthorized when a passenger opens operations routes (AC-04)', () => {
    renderApp('/ops', authed(passenger));
    expect(screen.getByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Operations Dashboard' })).toBeNull();
    renderApp('/ops/flights', authed(passenger));
    expect(screen.getAllByRole('heading', { name: 'Access denied' })).toHaveLength(2);
  });

  it('shows Unauthorized when an ops agent opens passenger routes (AC-05)', () => {
    renderApp('/passenger/trips', authed(opsAgent));
    expect(screen.getByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'My Trips' })).toBeNull();
  });

  it('grants nothing to a user without a supported role (AC-12)', () => {
    for (const path of ['/passenger', '/ops', '/']) {
      const { unmount } = renderApp(path, authed(noRoleUser));
      expect(screen.getByRole('heading', { name: 'Access denied' })).toBeInTheDocument();
      expect(screen.getByText(/no SkyLink role/)).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /dashboard|trips|operations/i })).toBeNull();
      expect(screen.getByRole('button', { name: 'Sign Out' })).toBeInTheDocument();
      unmount();
    }
  });

  it('renders Not Found for unknown routes', () => {
    renderApp('/does-not-exist', authed(passenger));
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
  });

  it('sends "/" to the role home', () => {
    renderApp('/', authed(passenger));
    expect(screen.getByRole('heading', { name: 'Passenger Dashboard' })).toBeInTheDocument();
  });
});

describe('passenger experience (AC-01)', () => {
  it('shows identity, role, placeholder and passenger-only navigation', async () => {
    renderApp('/passenger', authed(passenger));
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('link').map((l) => l.textContent)).toEqual(['Dashboard', 'My Trips']);
    expect(within(nav).getByRole('button', { name: 'Sign Out' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /flight operations/i })).toBeNull();
    expect(screen.getByText('Paula Passenger', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getAllByText('Passenger').length).toBeGreaterThan(0);
    expect(screen.getByText('Upcoming trips')).toBeInTheDocument();
    expect(await screen.findByTestId('backend-status')).toHaveTextContent('ROLE_X');
  });

  it('My Trips is a clearly-marked placeholder', async () => {
    renderApp('/passenger', authed(passenger));
    await userEvent.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'My Trips' }));
    expect(screen.getByRole('heading', { name: 'My Trips' })).toBeInTheDocument();
    expect(screen.getByText(/later milestone/)).toBeInTheDocument();
  });
});

describe('operations experience (AC-02)', () => {
  it('shows identity, role, placeholder and ops-only navigation', () => {
    renderApp('/ops', authed(opsAgent));
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(within(nav).getAllByRole('link').map((l) => l.textContent)).toEqual([
      'Operations Dashboard',
      'Flight Operations',
    ]);
    expect(screen.queryByRole('link', { name: 'My Trips' })).toBeNull();
    expect(screen.getByText('Oscar Operations', { selector: 'strong' })).toBeInTheDocument();
    expect(screen.getAllByText('Operations Agent').length).toBeGreaterThan(0);
    expect(screen.getByText('Flight operations')).toBeInTheDocument();
  });

  it('Flight Operations is a clearly-marked placeholder', async () => {
    renderApp('/ops/flights', authed(opsAgent));
    expect(screen.getByRole('heading', { name: 'Flight Operations' })).toBeInTheDocument();
    expect(screen.getByText(/later milestone/)).toBeInTheDocument();
  });
});

describe('shell', () => {
  it('menu toggle exposes aria-expanded and controls the navigation', async () => {
    renderApp('/passenger', authed(passenger));
    const toggle = screen.getByRole('button', { name: 'Menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveAttribute('aria-controls', 'primary-navigation');
    await userEvent.click(toggle);
    expect(screen.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById('primary-navigation')).toBeInTheDocument();
  });

  it('has a skip link and a main landmark', () => {
    renderApp('/passenger', authed(passenger));
    expect(screen.getByRole('link', { name: 'Skip to main content' })).toHaveAttribute('href', '#main-content');
    expect(screen.getByRole('main')).toBeInTheDocument();
  });
});

describe('logout (AC-09)', () => {
  it('ends the Keycloak session, clears local state and requires login again', async () => {
    const { store } = renderApp('/passenger', authed(passenger));
    await userEvent.click(screen.getByRole('button', { name: 'Sign Out' }));
    expect(svc.logout).toHaveBeenCalledOnce();
    expect(store.getState().auth).toEqual({ status: 'UNAUTHENTICATED', user: null, error: null });
    expect(await screen.findByRole('button', { name: 'Sign In' })).toBeInTheDocument();
    expect(screen.queryByText('Paula Passenger')).toBeNull();
  });
});
