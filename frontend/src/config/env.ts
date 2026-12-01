function required(name: keyof ImportMetaEnv): string {
  const value = import.meta.env[name];
  if (!value) {
    throw new Error(`Missing required configuration ${name}. Copy .env.example to .env.local.`);
  }
  return value.replace(/\/+$/, '');
}

export const env = {
  keycloakUrl: required('VITE_KEYCLOAK_URL'),
  keycloakRealm: required('VITE_KEYCLOAK_REALM'),
  keycloakClientId: required('VITE_KEYCLOAK_CLIENT_ID'),
  apiBaseUrl: required('VITE_API_BASE_URL'),
} as const;
