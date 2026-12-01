import { createStore } from '../../app/store';
import * as authService from './services/authService';
import { initializeAuth, sessionLost, signOut } from './authSlice';

vi.mock('./services/authService', async () => (await import('../../test/mockAuthService')).authServiceMock());
const svc = vi.mocked(authService);

beforeEach(() => vi.clearAllMocks());

describe('auth state machine', () => {
  it('starts INITIALIZING', () => {
    expect(createStore().getState().auth.status).toBe('INITIALIZING');
  });

  it('becomes AUTHENTICATED with the mapped user', async () => {
    svc.initAuth.mockResolvedValue(true);
    svc.getClaims.mockReturnValue({ sub: 'u1', preferred_username: 'opsagent1', realm_access: { roles: ['ops-agent'] } });
    const store = createStore();
    const pending = store.dispatch(initializeAuth());
    expect(store.getState().auth.status).toBe('INITIALIZING');
    await pending;
    expect(store.getState().auth).toMatchObject({ status: 'AUTHENTICATED', user: { id: 'u1', roles: ['ops-agent'] } });
  });

  it('becomes UNAUTHENTICATED when no session exists', async () => {
    svc.initAuth.mockResolvedValue(false);
    const store = createStore();
    await store.dispatch(initializeAuth());
    expect(store.getState().auth).toMatchObject({ status: 'UNAUTHENTICATED', user: null });
  });

  it('becomes AUTHENTICATION_ERROR when init fails', async () => {
    svc.initAuth.mockRejectedValue(new Error('network down'));
    const store = createStore();
    await store.dispatch(initializeAuth());
    const { auth } = store.getState();
    expect(auth.status).toBe('AUTHENTICATION_ERROR');
    expect(auth.error).toMatch(/sign-in service/);
    expect(auth.error).not.toMatch(/network down/);
  });

  it('becomes AUTHENTICATION_ERROR when the token has no subject', async () => {
    svc.initAuth.mockResolvedValue(true);
    svc.getClaims.mockReturnValue({});
    const store = createStore();
    await store.dispatch(initializeAuth());
    expect(store.getState().auth.status).toBe('AUTHENTICATION_ERROR');
  });

  it('never stores tokens in state', async () => {
    svc.initAuth.mockResolvedValue(true);
    svc.getClaims.mockReturnValue({ sub: 'u1', realm_access: { roles: ['passenger'] } });
    const store = createStore();
    await store.dispatch(initializeAuth());
    expect(JSON.stringify(store.getState())).not.toMatch(/token/i);
  });

  it('sessionLost clears the user and explains why', () => {
    const store = createStore({ auth: { status: 'AUTHENTICATED', user: { id: '1', username: 'x', roles: [] }, error: null } });
    store.dispatch(sessionLost());
    expect(store.getState().auth).toMatchObject({ status: 'UNAUTHENTICATED', user: null });
    expect(store.getState().auth.error).toMatch(/expired/);
  });

  it('signOut clears local state and calls Keycloak logout', async () => {
    const store = createStore({ auth: { status: 'AUTHENTICATED', user: { id: '1', username: 'x', roles: ['passenger'] }, error: null } });
    await store.dispatch(signOut());
    expect(svc.logout).toHaveBeenCalledOnce();
    expect(store.getState().auth).toEqual({ status: 'UNAUTHENTICATED', user: null, error: null });
  });
});
