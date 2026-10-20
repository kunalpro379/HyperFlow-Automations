package com.idolize.authserver.service;

import com.idolize.authserver.config.AppProperties;
import com.idolize.authserver.dto.UserStatusResponse;
import com.idolize.authserver.dto.ValidateResponse;
import com.idolize.authserver.model.AppUser;
import com.idolize.authserver.model.Plan;
import com.idolize.authserver.repository.AppUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Service
public class AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthService.class);

    private final TokenVerifier tokenVerifier;
    private final AppUserRepository userRepository;
    private final AppProperties props;

    public AuthService(TokenVerifier tokenVerifier, AppUserRepository userRepository, AppProperties props) {
        this.tokenVerifier = tokenVerifier;
        this.userRepository = userRepository;
        this.props = props;
    }

    @Transactional
    public AppUser provisionOrUpdate(String rawToken) {
        Jwt jwt = tokenVerifier.verify(rawToken);
        String sub = tokenVerifier.extractSubject(jwt);
        String email = tokenVerifier.extractEmail(jwt);
        String username = tokenVerifier.extractUsername(jwt);
        String displayName = tokenVerifier.extractDisplayName(jwt);
        String idp = tokenVerifier.extractIdentityProvider(jwt);

        if (email == null) email = username != null ? username + "@local" : sub + "@local";
        if (username == null) username = email;

        final String finalEmail = email;
        final String finalUsername = username;

        return userRepository.findById(sub).map(existing -> {
            existing.setLastLoginAt(Instant.now());
            if (displayName != null) existing.setDisplayName(displayName);
            if (idp != null) existing.setIdentityProvider(idp);
            return userRepository.save(existing);
        }).orElseGet(() -> {
            Instant now = Instant.now();
            Instant trialEnds = now.plus(props.getTrialDays(), ChronoUnit.DAYS);

            AppUser newUser = AppUser.builder()
                    .keycloakId(sub)
                    .email(finalEmail)
                    .username(finalUsername)
                    .displayName(displayName)
                    .identityProvider(idp)
                    .trialStartedAt(now)
                    .trialEndsAt(trialEnds)
                    .trialActive(true)
                    .plan(Plan.TRIAL)
                    .blocked(false)
                    .createdAt(now)
                    .lastLoginAt(now)
                    .build();

            log.info("Provisioned new user: {} with {}-day trial until {}", finalEmail, props.getTrialDays(), trialEnds);
            return userRepository.save(newUser);
        });
    }

    @Transactional(readOnly = true)
    public ValidateResponse validateAccess(String rawToken) {
        try {
            Jwt jwt = tokenVerifier.verify(rawToken);
            String sub = tokenVerifier.extractSubject(jwt);

            AppUser user = userRepository.findById(sub).orElse(null);
            if (user == null) {
                user = provisionOrUpdate(rawToken);
            }

            if (user.isBlocked()) {
                return ValidateResponse.builder()
                        .allowed(false)
                        .userId(user.getKeycloakId())
                        .email(user.getEmail())
                        .username(user.getUsername())
                        .plan(user.getPlan().name())
                        .trialActive(false)
                        .trialDaysLeft(0)
                        .reason("Account is suspended or blocked. Please contact support.")
                        .build();
            }

            if (!user.hasAccess()) {
                return ValidateResponse.builder()
                        .allowed(false)
                        .userId(user.getKeycloakId())
                        .email(user.getEmail())
                        .username(user.getUsername())
                        .plan(user.getPlan().name())
                        .trialActive(false)
                        .trialDaysLeft(0)
                        .reason("7-day trial expired. Please upgrade your subscription to continue using WorkflowEngine.")
                        .build();
            }

            return ValidateResponse.builder()
                    .allowed(true)
                    .userId(user.getKeycloakId())
                    .email(user.getEmail())
                    .username(user.getUsername())
                    .plan(user.getPlan().name())
                    .trialActive(user.isTrialActive() && !user.isTrialExpired())
                    .trialDaysLeft(user.trialDaysLeft())
                    .reason("Access granted")
                    .build();

        } catch (Exception e) {
            log.error("Token validation error: {}", e.getMessage());
            return ValidateResponse.builder()
                    .allowed(false)
                    .reason("Invalid or expired Keycloak token: " + e.getMessage())
                    .build();
        }
    }

    public UserStatusResponse getUserStatus(String rawToken) {
        Jwt jwt = tokenVerifier.verify(rawToken);
        String sub = tokenVerifier.extractSubject(jwt);
        AppUser user = userRepository.findById(sub)
                .orElseThrow(() -> new RuntimeException("User record not found"));

        return UserStatusResponse.builder()
                .keycloakId(user.getKeycloakId())
                .email(user.getEmail())
                .username(user.getUsername())
                .displayName(user.getDisplayName())
                .identityProvider(user.getIdentityProvider())
                .plan(user.getPlan().name())
                .trialActive(user.isTrialActive())
                .trialDaysLeft(user.trialDaysLeft())
                .trialEndsAt(user.getTrialEndsAt())
                .hasAccess(user.hasAccess())
                .blocked(user.isBlocked())
                .createdAt(user.getCreatedAt())
                .lastLoginAt(user.getLastLoginAt())
                .build();
    }
}
