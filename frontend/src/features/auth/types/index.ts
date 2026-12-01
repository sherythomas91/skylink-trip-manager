/** Business roles supported by SkyLink. Values equal the Keycloak realm role names. */
export type AppRole = 'passenger' | 'ops-agent';

export const APP_ROLES: readonly AppRole[] = ['passenger', 'ops-agent'];

export type AuthStatus = 'INITIALIZING' | 'AUTHENTICATED' | 'UNAUTHENTICATED' | 'AUTHENTICATION_ERROR';

export interface AuthUser {
  id: string;
  username: string;
  displayName?: string;
  email?: string;
  roles: AppRole[];
}

/** Subset of the OIDC token claims the app reads. Everything but `sub` may be absent. */
export interface TokenClaims {
  sub?: string;
  preferred_username?: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  realm_access?: { roles?: unknown };
}
