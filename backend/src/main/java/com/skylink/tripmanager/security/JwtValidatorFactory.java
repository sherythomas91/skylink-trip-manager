package com.skylink.tripmanager.security;

import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.util.StringUtils;

/** Builds the validator chain: timestamps (exp/nbf), issuer and, when configured, audience. */
public final class JwtValidatorFactory {

    private JwtValidatorFactory() {}

    public static OAuth2TokenValidator<Jwt> create(String issuerUri, String expectedAudience) {
        OAuth2TokenValidator<Jwt> defaults = JwtValidators.createDefaultWithIssuer(issuerUri);
        if (!StringUtils.hasText(expectedAudience)) {
            return defaults;
        }
        OAuth2TokenValidator<Jwt> audience = jwt -> jwt.getAudience() != null
                && jwt.getAudience().contains(expectedAudience)
                ? OAuth2TokenValidatorResult.success()
                : OAuth2TokenValidatorResult.failure(
                        new OAuth2Error("invalid_token", "The required audience is missing", null));
        return jwt -> {
            OAuth2TokenValidatorResult first = defaults.validate(jwt);
            return first.hasErrors() ? first : audience.validate(jwt);
        };
    }
}
