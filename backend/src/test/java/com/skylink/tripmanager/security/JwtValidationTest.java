package com.skylink.tripmanager.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.JwtDecoder;

/** Exercises the real signature + validator chain against locally signed tokens. */
class JwtValidationTest {

    private final JwtDecoder decoder = TestTokens.decoder(TestTokens.AUDIENCE);

    @Test
    void acceptsValidToken() {
        assertThat(decoder.decode(TestTokens.builder().roles("passenger").build()).getSubject()).isNotBlank();
    }

    @Test
    void rejectsExpiredToken() {
        String token = TestTokens.builder().expiresAt(Instant.now().minusSeconds(600)).build();
        assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(BadJwtException.class);
    }

    @Test
    void rejectsWrongIssuer() {
        String token = TestTokens.builder().issuer("http://evil.example/realms/skylink").build();
        assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(BadJwtException.class);
    }

    @Test
    void rejectsWrongOrMissingAudience() {
        assertThatThrownBy(() -> decoder.decode(TestTokens.builder().audience("account").build()))
                .isInstanceOf(BadJwtException.class);
        assertThatThrownBy(() -> decoder.decode(TestTokens.builder().audience(null).build()))
                .isInstanceOf(BadJwtException.class);
    }

    @Test
    void skipsAudienceCheckWhenNotConfigured() {
        assertThat(TestTokens.decoder("").decode(TestTokens.builder().audience("account").build())).isNotNull();
    }

    @Test
    void rejectsTokenSignedByUnknownKey() {
        String token = TestTokens.builder().signedByUnknownKey().build();
        assertThatThrownBy(() -> decoder.decode(token)).isInstanceOf(BadJwtException.class);
    }

    @Test
    void rejectsMalformedToken() {
        assertThatThrownBy(() -> decoder.decode("not.a.jwt")).isInstanceOf(BadJwtException.class);
    }
}
