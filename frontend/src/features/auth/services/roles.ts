import { APP_ROLES, type AppRole, type AuthUser, type TokenClaims } from '../types';

/** Extracts supported business roles from `realm_access.roles`; tolerant of missing/malformed claims. */
export function extractRoles(claims: TokenClaims | undefined): AppRole[] {
  const raw = claims?.realm_access?.roles;
  if (!Array.isArray(raw)) return [];
  return APP_ROLES.filter((role) => raw.includes(role));
}

/**
 * Single role used for landing page and navigation. A user holding both roles
 * (not expected in M1) is treated as an ops agent; route guards still honour every held role.
 */
export function primaryRole(roles: readonly AppRole[]): AppRole | undefined {
  if (roles.includes('ops-agent')) return 'ops-agent';
  if (roles.includes('passenger')) return 'passenger';
  return undefined;
}

export const ROLE_LABELS: Record<AppRole, string> = {
  passenger: 'Passenger',
  'ops-agent': 'Operations Agent',
};

export const ROLE_HOME: Record<AppRole, string> = {
  passenger: '/passenger',
  'ops-agent': '/ops',
};

export function homePathFor(roles: readonly AppRole[]): string {
  const role = primaryRole(roles);
  return role ? ROLE_HOME[role] : '/unauthorized';
}

export function userFromClaims(claims: TokenClaims | undefined): AuthUser | undefined {
  if (!claims?.sub) return undefined;
  const fullName = [claims.given_name, claims.family_name].filter(Boolean).join(' ');
  const user: AuthUser = {
    id: claims.sub,
    username: claims.preferred_username ?? claims.sub,
    roles: extractRoles(claims),
  };
  const displayName = claims.name || fullName;
  if (displayName) user.displayName = displayName;
  if (claims.email) user.email = claims.email;
  return user;
}

export function nameOf(user: AuthUser): string {
  return user.displayName ?? user.username;
}
