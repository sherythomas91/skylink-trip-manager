import { extractRoles, homePathFor, primaryRole, userFromClaims } from './roles';

describe('extractRoles', () => {
  it('extracts supported roles from realm_access.roles', () => {
    expect(extractRoles({ realm_access: { roles: ['passenger'] } })).toEqual(['passenger']);
    expect(extractRoles({ realm_access: { roles: ['ops-agent'] } })).toEqual(['ops-agent']);
  });

  it('ignores unsupported roles such as offline_access', () => {
    expect(extractRoles({ realm_access: { roles: ['offline_access', 'uma_authorization', 'passenger'] } })).toEqual([
      'passenger',
    ]);
  });

  it('does not grant roles when claims are missing or malformed', () => {
    expect(extractRoles(undefined)).toEqual([]);
    expect(extractRoles({})).toEqual([]);
    expect(extractRoles({ realm_access: {} })).toEqual([]);
    expect(extractRoles({ realm_access: { roles: 'passenger' } })).toEqual([]);
    expect(extractRoles({ realm_access: { roles: ['PASSENGER', 'ops_agent'] } })).toEqual([]);
  });
});

describe('primaryRole / homePathFor', () => {
  it('routes by role and denies by default', () => {
    expect(homePathFor(['passenger'])).toBe('/passenger');
    expect(homePathFor(['ops-agent'])).toBe('/ops');
    expect(homePathFor([])).toBe('/unauthorized');
    expect(primaryRole([])).toBeUndefined();
  });
});

describe('userFromClaims', () => {
  it('maps a full claim set', () => {
    expect(
      userFromClaims({
        sub: 'abc', preferred_username: 'passenger1', name: 'Paula Passenger', email: 'p@x.io',
        realm_access: { roles: ['passenger'] },
      }),
    ).toEqual({ id: 'abc', username: 'passenger1', displayName: 'Paula Passenger', email: 'p@x.io', roles: ['passenger'] });
  });

  it('does not assume optional claims exist', () => {
    const user = userFromClaims({ sub: 'abc' });
    expect(user).toEqual({ id: 'abc', username: 'abc', roles: [] });
    expect(user).not.toHaveProperty('email');
    expect(user).not.toHaveProperty('displayName');
  });

  it('falls back to given/family name and rejects tokens without subject', () => {
    expect(userFromClaims({ sub: 's', given_name: 'Ada', family_name: 'Lovelace' })?.displayName).toBe('Ada Lovelace');
    expect(userFromClaims({})).toBeUndefined();
  });
});
