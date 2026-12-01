package com.skylink.tripmanager.security;

import java.util.Arrays;
import java.util.Optional;

/**
 * The business roles supported by SkyLink and their Keycloak realm role names.
 * Any other realm role (offline_access, uma_authorization, ...) is deliberately ignored.
 */
public enum AppRole {
    PASSENGER("passenger"),
    OPS_AGENT("ops-agent");

    private final String realmRole;

    AppRole(String realmRole) {
        this.realmRole = realmRole;
    }

    public String realmRole() {
        return realmRole;
    }

    public String authority() {
        return "ROLE_" + name();
    }

    public static Optional<AppRole> fromRealmRole(String realmRole) {
        return Arrays.stream(values()).filter(r -> r.realmRole.equals(realmRole)).findFirst();
    }
}
