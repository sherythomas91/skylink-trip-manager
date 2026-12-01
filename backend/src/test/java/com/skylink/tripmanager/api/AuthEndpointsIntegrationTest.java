package com.skylink.tripmanager.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.skylink.tripmanager.security.TestTokens;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

/**
 * Full filter chain + method security with real JWT parsing. Only the key source is swapped
 * (local key instead of Keycloak's JWK endpoint); validators and role mapping are production code.
 */
@SpringBootTest
@AutoConfigureMockMvc
class AuthEndpointsIntegrationTest {

    @TestConfiguration
    static class LocalKeyDecoder {
        @Bean
        @Primary
        JwtDecoder testJwtDecoder() {
            return TestTokens.decoder(TestTokens.AUDIENCE);
        }
    }

    @Autowired MockMvc mvc;

    private ResultActions call(String path, String token) throws Exception {
        var req = get(path);
        if (token != null) {
            req = req.header(HttpHeaders.AUTHORIZATION, "Bearer " + token);
        }
        return mvc.perform(req);
    }

    @Test
    void meReturnsIdentityAndMappedRoles() throws Exception {
        call("/api/v1/auth/me", TestTokens.builder().roles("passenger", "offline_access").build())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.subject").value("11111111-2222-3333-4444-555555555555"))
                .andExpect(jsonPath("$.username").value("tester"))
                .andExpect(jsonPath("$.authorities[0]").value("ROLE_PASSENGER"))
                .andExpect(jsonPath("$.authorities.length()").value(1));
    }

    @Test
    void meWorksForTokenWithNoSupportedRole() throws Exception {
        call("/api/v1/auth/me", TestTokens.builder().roles("offline_access").build())
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authorities.length()").value(0));
    }

    @Test
    void missingTokenIs401WithStructuredBody() throws Exception {
        call("/api/v1/auth/me", null)
                .andExpect(status().isUnauthorized())
                .andExpect(header().string(HttpHeaders.WWW_AUTHENTICATE, "Bearer"))
                .andExpect(content().contentTypeCompatibleWith("application/json"))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.path").value("/api/v1/auth/me"));
    }

    @Test
    void malformedTokenIs401() throws Exception {
        call("/api/v1/auth/me", "garbage").andExpect(status().isUnauthorized());
    }

    @Test
    void expiredTokenIs401() throws Exception {
        call("/api/v1/auth/me", TestTokens.builder().roles("passenger")
                .expiresAt(Instant.now().minusSeconds(600)).build())
                .andExpect(status().isUnauthorized());
    }

    @Test
    void wrongSignatureAndWrongIssuerAre401() throws Exception {
        call("/api/v1/auth/me", TestTokens.builder().signedByUnknownKey().build())
                .andExpect(status().isUnauthorized());
        call("/api/v1/auth/me", TestTokens.builder().issuer("http://evil/realms/x").build())
                .andExpect(status().isUnauthorized());
    }

    @Test
    void passengerCanReachPassengerAreaOnly() throws Exception {
        String token = TestTokens.builder().roles("passenger").build();
        call("/api/v1/passenger/access", token).andExpect(status().isOk());
        call("/api/v1/ops/access", token).andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void opsAgentCanReachOpsAreaOnly() throws Exception {
        String token = TestTokens.builder().roles("ops-agent").build();
        call("/api/v1/ops/access", token).andExpect(status().isOk());
        call("/api/v1/passenger/access", token).andExpect(status().isForbidden());
    }

    @Test
    void userWithoutSupportedRoleIsForbiddenEverywhereRestricted() throws Exception {
        String token = TestTokens.builder().roles("something-else").build();
        call("/api/v1/passenger/access", token).andExpect(status().isForbidden());
        call("/api/v1/ops/access", token).andExpect(status().isForbidden());
    }

    @Test
    void restrictedEndpointsWithoutTokenAre401() throws Exception {
        call("/api/v1/ops/access", null).andExpect(status().isUnauthorized());
    }

    @Test
    void healthIsPublic() throws Exception {
        call("/actuator/health", null).andExpect(status().isOk());
    }

    @Test
    void corsAllowsOnlyConfiguredOrigin() throws Exception {
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options("/api/v1/auth/me")
                        .header("Origin", "http://localhost:5173")
                        .header("Access-Control-Request-Method", "GET")
                        .header("Access-Control-Request-Headers", "authorization"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:5173"));
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options("/api/v1/auth/me")
                        .header("Origin", "http://evil.example")
                        .header("Access-Control-Request-Method", "GET"))
                .andExpect(status().isForbidden());
    }
}
