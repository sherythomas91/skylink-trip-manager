import type { AppRole } from '../../features/auth/types';

export interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

/** Role -> navigation entries. Sign Out is rendered separately as an action, not a link. */
export const NAV_ITEMS: Record<AppRole, NavItem[]> = {
  passenger: [
    { to: '/passenger', label: 'Dashboard', end: true },
    { to: '/passenger/trips', label: 'My Trips' },
  ],
  'ops-agent': [
    { to: '/ops', label: 'Operations Dashboard', end: true },
    { to: '/ops/flights', label: 'Flight Operations' },
  ],
};
