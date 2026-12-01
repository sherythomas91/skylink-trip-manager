package com.skylink.tripmanager.config;

import com.skylink.tripmanager.security.JwtValidatorFactory;
import com.skylink.tripmanager.security.KeycloakJwtAuthenticationConverter;
import com.skylink.tripmanager.security.RestSecurityErrorHandlers;
import java.util.List;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Bean
    SecurityFilterChain securityFilterChain(HttpSecurity http, RestSecurityErrorHandlers errors) throws Exception {
        http
            // Stateless bearer-token API: no cookies/session, so CSRF does not apply.
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .cors(Customizer.withDefaults())
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                .requestMatchers("/actuator/health/**").permitAll()
                .anyRequest().authenticated())
            .oauth2ResourceServer(oauth -> oauth
                .jwt(jwt -> jwt.jwtAuthenticationConverter(KeycloakJwtAuthenticationConverter.create()))
                .authenticationEntryPoint(errors.authenticationEntryPoint())
                .accessDeniedHandler(errors.accessDeniedHandler()))
            .exceptionHandling(e -> e
                .authenticationEntryPoint(errors.authenticationEntryPoint())
                .accessDeniedHandler(errors.accessDeniedHandler()));
        return http.build();
    }

    /** Verifies signatures against Keycloak's JWK Set (cached by Nimbus) - no keys are hardcoded. */
    @Bean
    JwtDecoder jwtDecoder(SkylinkSecurityProperties props) {
        NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(props.jwkSetUri()).build();
        decoder.setJwtValidator(JwtValidatorFactory.create(props.issuerUri(), props.expectedAudience()));
        return decoder;
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource(SkylinkSecurityProperties props) {
        CorsConfiguration cors = new CorsConfiguration();
        cors.setAllowedOrigins(props.allowedOrigins());
        cors.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept"));
        cors.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cors);
        return source;
    }
}
