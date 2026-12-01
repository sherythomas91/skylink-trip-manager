package com.skylink.tripmanager.security;

import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;

/** Factory for the single, reusable JWT -> Authentication converter used by the whole API. */
public final class KeycloakJwtAuthenticationConverter {

    private KeycloakJwtAuthenticationConverter() {}

    public static JwtAuthenticationConverter create() {
        JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(new KeycloakRealmRoleConverter());
        return converter;
    }
}
