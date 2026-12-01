package com.skylink.tripmanager.security;

import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;

/** Issues Keycloak-shaped JWTs signed with a throw-away test key. Test use only. */
public final class TestTokens {

    public static final String ISSUER = "http://localhost:8180/realms/skylink";
    public static final String AUDIENCE = "skylink-api";

    private static final KeyPair KEYS = generate();
    private static final KeyPair OTHER_KEYS = generate();

    private TestTokens() {}

    private static KeyPair generate() {
        try {
            KeyPairGenerator g = KeyPairGenerator.getInstance("RSA");
            g.initialize(2048);
            return g.generateKeyPair();
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    public static RSAPublicKey publicKey() {
        return (RSAPublicKey) KEYS.getPublic();
    }

    /** Production validator chain, verifying against the local test key instead of Keycloak's JWKS. */
    public static JwtDecoder decoder(String expectedAudience) {
        NimbusJwtDecoder d = NimbusJwtDecoder.withPublicKey(publicKey()).build();
        d.setJwtValidator(JwtValidatorFactory.create(ISSUER, expectedAudience));
        return d;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static final class Builder {
        private String issuer = ISSUER;
        private String audience = AUDIENCE;
        private Instant expiresAt = Instant.now().plusSeconds(300);
        private List<String> roles = List.of();
        private boolean signWithOtherKey;

        public Builder issuer(String v) { this.issuer = v; return this; }
        public Builder audience(String v) { this.audience = v; return this; }
        public Builder expiresAt(Instant v) { this.expiresAt = v; return this; }
        public Builder roles(String... v) { this.roles = List.of(v); return this; }
        public Builder signedByUnknownKey() { this.signWithOtherKey = true; return this; }

        public String build() {
            try {
                JWTClaimsSet.Builder claims = new JWTClaimsSet.Builder()
                        .issuer(issuer)
                        .subject("11111111-2222-3333-4444-555555555555")
                        .issueTime(Date.from(Instant.now().minusSeconds(10)))
                        .expirationTime(Date.from(expiresAt))
                        .claim("preferred_username", "tester")
                        .claim("realm_access", Map.of("roles", roles));
                if (audience != null) {
                    claims.audience(audience);
                }
                SignedJWT jwt = new SignedJWT(new JWSHeader(JWSAlgorithm.RS256), claims.build());
                KeyPair kp = signWithOtherKey ? OTHER_KEYS : KEYS;
                jwt.sign(new RSASSASigner((RSAPrivateKey) kp.getPrivate()));
                return jwt.serialize();
            } catch (JOSEException e) {
                throw new IllegalStateException(e);
            }
        }
    }
}
