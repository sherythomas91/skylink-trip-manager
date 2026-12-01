import { render } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../app/router/AppRoutes';
import { createStore, type RootState } from '../app/store';
import type { AppRole, AuthUser } from '../features/auth/types';

export const passenger: AuthUser = {
  id: 'p-1', username: 'passenger1', displayName: 'Paula Passenger', email: 'p@skylink.local', roles: ['passenger'],
};
export const opsAgent: AuthUser = {
  id: 'o-1', username: 'opsagent1', displayName: 'Oscar Operations', roles: ['ops-agent'],
};
export const noRoleUser: AuthUser = { id: 'n-1', username: 'nobody', roles: [] };

export const authed = (user: AuthUser): RootState['auth'] => ({ status: 'AUTHENTICATED', user, error: null });
export const state = (auth: RootState['auth']) => ({ auth });

export function renderApp(path: string, auth: RootState['auth']) {
  const store = createStore(state(auth));
  const utils = render(
    <Provider store={store}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </Provider>,
  );
  return { store, ...utils };
}

export type { AppRole };
