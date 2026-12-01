import Keycloak from 'keycloak-js';
import { env } from '../../../config/env';
import type { TokenClaims } from '../types';

/**
 * Thin wrapper around keycloak-js (OIDC Authorization Code Flow + PKCE S256).
 *
 * Token strategy: access/refresh/ID tokens live ONLY in the keycloak-js instance's memory.
 * Nothing is written to localStorage/sessionStorage/cookies by the app, and tokens are never
 * put in the Redux store. After a page reload the session is silently restored from the
 * Keycloak SSO session (check-sso in a hidden iframe), which is why no persistence is needed.
 */
const keycloak = new Keycloak({
  url: env.keycloakUrl,
  realm: env.keycloakRealm,
  clientId: env.keycloakClientId,
});

let initPromise: Promise<boolean> | undefined;

/** Idempotent (safe under React StrictMode). Resolves true when a session exists. */
export function initAuth(): Promise<boolean> {
  initPromise ??= keycloak.init({
    onLoad: 'check-sso',
    pkceMethod: 'S256',
    silentCheckSsoRedirectUri: `${window.location.origin}/silent-check-sso.html`,
    // The session-status iframe needs third-party cookies; we rely on token refresh instead.
    checkLoginIframe: false,
  });
  return initPromise;
}

export function getClaims(): TokenClaims | undefined {
  return keycloak.tokenParsed as TokenClaims | undefined;
}

export function login(redirectPath = '/'): Promise<void> {
  return keycloak.login({ redirectUri: `${window.location.origin}${redirectPath}` });
}

export function logout(): Promise<void> {
  const redirectUri = `${window.location.origin}/login`;
  keycloak.clearToken();
  return keycloak.logout({ redirectUri });
}

/** Refreshes only when the token expires within `minValiditySeconds`; returns the current token. */
export async function getAccessToken(minValiditySeconds = 30): Promise<string | undefined> {
  if (!keycloak.authenticated) return undefined;
  await keycloak.updateToken(minValiditySeconds);
  return keycloak.token;
}

/** Registers a callback for when silent refresh fails (session ended elsewhere / refresh expired). */
export function onSessionLost(callback: () => void): void {
  keycloak.onAuthRefreshError = callback;
  keycloak.onTokenExpired = () => {
    keycloak.updateToken(30).catch(callback);
  };
}
