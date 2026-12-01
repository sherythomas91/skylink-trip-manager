package com.skylink.tripmanager.security;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.jwt.Jwt;

class KeycloakRealmRoleConverterTest {

    private final KeycloakRealmRoleConverter converter = new KeycloakRealmRoleConverter();

    private static Jwt jwt(Map<String, Object> claims) {
        Jwt.Builder b = Jwt.withTokenValue("t").header("alg", "none").subject("s")
                .issuedAt(Instant.now()).expiresAt(Instant.now().plusSeconds(60));
        claims.forEach(b::claim);
        return b.build();
    }

    private List<String> authorities(Map<String, Object> claims) {
        return converter.convert(jwt(claims.isEmpty() ? Map.of("x", "y") : claims)).stream()
                .map(GrantedAuthority::getAuthority).sorted().toList();
    }

    @Test
    void mapsPassenger() {
        assertThat(authorities(Map.of("realm_access", Map.of("roles", List.of("passenger")))))
                .containsExactly("ROLE_PASSENGER");
    }

    @Test
    void mapsOpsAgent() {
        assertThat(authorities(Map.of("realm_access", Map.of("roles", List.of("ops-agent")))))
                .containsExactly("ROLE_OPS_AGENT");
    }

    @Test
    void ignoresUnsupportedRolesAndDeduplicates() {
        assertThat(authorities(Map.of("realm_access",
                Map.of("roles", List.of("offline_access", "uma_authorization", "passenger", "passenger")))))
                .containsExactly("ROLE_PASSENGER");
    }

    @Test
    void isCaseSensitiveAndDoesNotAcceptEnumNames() {
        assertThat(authorities(Map.of("realm_access", Map.of("roles", List.of("PASSENGER", "OPS_AGENT")))))
                .isEmpty();
    }

    @Test
    void missingOrMalformedClaimsYieldNoAuthorities() {
        assertThat(authorities(Map.of())).isEmpty();
        assertThat(authorities(Map.of("realm_access", "nonsense"))).isEmpty();
        assertThat(authorities(Map.of("realm_access", Map.of("roles", "passenger")))).isEmpty();
        assertThat(authorities(Map.of("realm_access", Map.of("roles", List.of(1, 2))))).isEmpty();
    }
}
