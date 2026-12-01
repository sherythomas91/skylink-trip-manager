import { vi } from 'vitest';

/** Factory for vi.mock('.../authService'): isolates tests from keycloak-js. */
export const authServiceMock = () => ({
  initAuth: vi.fn(),
  getClaims: vi.fn(),
  login: vi.fn().mockResolvedValue(undefined),
  logout: vi.fn().mockResolvedValue(undefined),
  getAccessToken: vi.fn().mockResolvedValue('test-token'),
  onSessionLost: vi.fn(),
});
