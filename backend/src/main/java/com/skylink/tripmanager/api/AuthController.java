package com.skylink.tripmanager.api;

import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    public record CurrentUser(String subject, String username, List<String> authorities) {}

    /** Identity comes exclusively from the validated JWT in the security context. */
    @GetMapping("/me")
    public CurrentUser me(@AuthenticationPrincipal Jwt jwt, org.springframework.security.core.Authentication auth) {
        List<String> authorities = auth.getAuthorities().stream().map(GrantedAuthority::getAuthority).sorted().toList();
        return new CurrentUser(jwt.getSubject(), jwt.getClaimAsString("preferred_username"), authorities);
    }
}
