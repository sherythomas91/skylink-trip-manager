package com.skylink.tripmanager.api;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Minimal role-gated probes that demonstrate (and let tests verify) server-side
 * authorization. They carry no business logic; real passenger/ops APIs arrive in later milestones.
 */
@RestController
@RequestMapping("/api/v1")
public class AccessController {

    public record AccessCheck(String area, String status) {}

    @GetMapping("/passenger/access")
    @PreAuthorize("hasRole('PASSENGER')")
    public AccessCheck passengerAccess() {
        return new AccessCheck("passenger", "granted");
    }

    @GetMapping("/ops/access")
    @PreAuthorize("hasRole('OPS_AGENT')")
    public AccessCheck opsAccess() {
        return new AccessCheck("ops", "granted");
    }
}
