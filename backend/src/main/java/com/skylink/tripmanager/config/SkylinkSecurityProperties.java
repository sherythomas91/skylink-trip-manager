package com.skylink.tripmanager.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Externalised security configuration. Bound from {@code skylink.security.*}
 * (see application.yml; values come from the KEYCLOAK_* environment variables).
 *
 * @param issuerUri        expected {@code iss} claim, e.g. http://localhost:8180/realms/skylink
 * @param jwkSetUri        Keycloak JWK Set endpoint used to verify signatures
 * @param expectedAudience required {@code aud} value; blank disables audience validation
 * @param allowedOrigins   origins permitted by CORS
 */
@ConfigurationProperties(prefix = "skylink.security")
public record SkylinkSecurityProperties(
        String issuerUri,
        String jwkSetUri,
        String expectedAudience,
        List<String> allowedOrigins) {

    public SkylinkSecurityProperties {
        allowedOrigins = allowedOrigins == null ? List.of() : List.copyOf(allowedOrigins);
    }
}
