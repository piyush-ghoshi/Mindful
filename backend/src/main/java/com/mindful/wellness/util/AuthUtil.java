package com.mindful.wellness.util;

import com.mindful.wellness.entity.User;
import com.mindful.wellness.entity.UserRole;
import com.mindful.wellness.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.UUID;

/**
 * Utility for resolving the authenticated user's UUID from the security context.
 *
 * The JWT subject is the user's email. Controllers must look up the UUID via this helper
 * rather than trying to parse authentication.getName() as a UUID directly.
 */
@Component
@RequiredArgsConstructor
public class AuthUtil {

    private final UserRepository userRepository;

    /**
     * Return the UUID of the currently authenticated user.
     *
     * @param authentication Spring Security authentication object
     * @return the user's UUID
     * @throws IllegalArgumentException if the user cannot be found
     */
    public UUID getUserId(Authentication authentication) {
        if (authentication == null) {
            throw new IllegalArgumentException("No authentication context found");
        }
        if (authentication.getPrincipal() instanceof User user) {
            return user.getId();
        }
        String email = authentication.getName();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found: " + email));
        return user.getId();
    }

    /**
     * Return the full User entity for the currently authenticated user.
     */
    public User getUser(Authentication authentication) {
        if (authentication == null) {
            throw new IllegalArgumentException("No authentication context found");
        }
        if (authentication.getPrincipal() instanceof User user) {
            return user;
        }
        String email = authentication.getName();
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new IllegalArgumentException("Authenticated user not found: " + email));
    }

    // ── Convenience methods that pull from SecurityContextHolder ──────────────

    /**
     * Return the UUID of the currently authenticated user without requiring
     * an explicit Authentication parameter.
     */
    public UUID getCurrentUserId() {
        return getUserId(SecurityContextHolder.getContext().getAuthentication());
    }

    /**
     * Return the full User entity for the currently authenticated user without
     * requiring an explicit Authentication parameter.
     */
    public User getCurrentUser() {
        return getUser(SecurityContextHolder.getContext().getAuthentication());
    }

    /**
     * Return the role of the currently authenticated user.
     *
     * SECURITY: Role is derived exclusively from the database record.
     * Client-supplied headers (X-User-Role) are intentionally ignored
     * to prevent privilege escalation attacks.
     */
    public UserRole getCurrentUserRole() {
        return getCurrentUser().getRole();
    }
}

