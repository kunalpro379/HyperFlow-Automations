package com.idolize.authserver.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "app_users", indexes = {
    @Index(name = "idx_kc_id",  columnList = "keycloak_id"),
    @Index(name = "idx_email",  columnList = "email")
})
public class AppUser {

    /** Keycloak 'sub' claim — primary key */
    @Id
    @Column(name = "keycloak_id", nullable = false, length = 128)
    private String keycloakId;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Column(nullable = false, length = 100)
    private String username;

    @Column(name = "display_name", length = 200)
    private String displayName;

    /** google / github / local */
    @Column(name = "identity_provider", length = 50)
    private String identityProvider;

    // ── Trial ──────────────────────────────────────────────────
    @Column(name = "trial_started_at", nullable = false)
    private Instant trialStartedAt;

    @Column(name = "trial_ends_at", nullable = false)
    private Instant trialEndsAt;

    @Column(name = "trial_active", nullable = false)
    private boolean trialActive = true;

    // ── Subscription ────────────────────────────────────────────
    @Enumerated(EnumType.STRING)
    @Column(name = "plan", nullable = false, length = 30)
    private Plan plan = Plan.TRIAL;

    @Column(name = "plan_expires_at")
    private Instant planExpiresAt;

    // ── Meta ────────────────────────────────────────────────────
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "last_login_at")
    private Instant lastLoginAt;

    @Column(name = "blocked", nullable = false)
    private boolean blocked = false;

    public AppUser() {}

    public AppUser(String keycloakId, String email, String username, String displayName, String identityProvider, Instant trialStartedAt, Instant trialEndsAt, boolean trialActive, Plan plan, Instant planExpiresAt, Instant createdAt, Instant lastLoginAt, boolean blocked) {
        this.keycloakId = keycloakId;
        this.email = email;
        this.username = username;
        this.displayName = displayName;
        this.identityProvider = identityProvider;
        this.trialStartedAt = trialStartedAt;
        this.trialEndsAt = trialEndsAt;
        this.trialActive = trialActive;
        this.plan = plan != null ? plan : Plan.TRIAL;
        this.planExpiresAt = planExpiresAt;
        this.createdAt = createdAt;
        this.lastLoginAt = lastLoginAt;
        this.blocked = blocked;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private String keycloakId;
        private String email;
        private String username;
        private String displayName;
        private String identityProvider;
        private Instant trialStartedAt;
        private Instant trialEndsAt;
        private boolean trialActive = true;
        private Plan plan = Plan.TRIAL;
        private Instant planExpiresAt;
        private Instant createdAt;
        private Instant lastLoginAt;
        private boolean blocked = false;

        public Builder keycloakId(String keycloakId) { this.keycloakId = keycloakId; return this; }
        public Builder email(String email) { this.email = email; return this; }
        public Builder username(String username) { this.username = username; return this; }
        public Builder displayName(String displayName) { this.displayName = displayName; return this; }
        public Builder identityProvider(String identityProvider) { this.identityProvider = identityProvider; return this; }
        public Builder trialStartedAt(Instant trialStartedAt) { this.trialStartedAt = trialStartedAt; return this; }
        public Builder trialEndsAt(Instant trialEndsAt) { this.trialEndsAt = trialEndsAt; return this; }
        public Builder trialActive(boolean trialActive) { this.trialActive = trialActive; return this; }
        public Builder plan(Plan plan) { this.plan = plan; return this; }
        public Builder planExpiresAt(Instant planExpiresAt) { this.planExpiresAt = planExpiresAt; return this; }
        public Builder createdAt(Instant createdAt) { this.createdAt = createdAt; return this; }
        public Builder lastLoginAt(Instant lastLoginAt) { this.lastLoginAt = lastLoginAt; return this; }
        public Builder blocked(boolean blocked) { this.blocked = blocked; return this; }

        public AppUser build() {
            return new AppUser(keycloakId, email, username, displayName, identityProvider, trialStartedAt, trialEndsAt, trialActive, plan, planExpiresAt, createdAt, lastLoginAt, blocked);
        }
    }

    @PrePersist
    void onCreate() { if (createdAt == null) createdAt = Instant.now(); }

    public boolean hasAccess() {
        if (blocked) return false;
        if (hasPaidPlan()) return true;
        return trialActive && Instant.now().isBefore(trialEndsAt);
    }

    public boolean hasPaidPlan() {
        return (plan == Plan.PERSONAL || plan == Plan.PRO || plan == Plan.ENTERPRISE)
            && planExpiresAt != null
            && Instant.now().isBefore(planExpiresAt);
    }

    public boolean isTrialExpired() {
        return Instant.now().isAfter(trialEndsAt);
    }

    public long trialDaysLeft() {
        long secs = trialEndsAt.getEpochSecond() - Instant.now().getEpochSecond();
        return Math.max(0, secs / 86_400);
    }

    public String getKeycloakId() { return keycloakId; }
    public void setKeycloakId(String keycloakId) { this.keycloakId = keycloakId; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getDisplayName() { return displayName; }
    public void setDisplayName(String displayName) { this.displayName = displayName; }
    public String getIdentityProvider() { return identityProvider; }
    public void setIdentityProvider(String identityProvider) { this.identityProvider = identityProvider; }
    public Instant getTrialStartedAt() { return trialStartedAt; }
    public void setTrialStartedAt(Instant trialStartedAt) { this.trialStartedAt = trialStartedAt; }
    public Instant getTrialEndsAt() { return trialEndsAt; }
    public void setTrialEndsAt(Instant trialEndsAt) { this.trialEndsAt = trialEndsAt; }
    public boolean isTrialActive() { return trialActive; }
    public void setTrialActive(boolean trialActive) { this.trialActive = trialActive; }
    public Plan getPlan() { return plan; }
    public void setPlan(Plan plan) { this.plan = plan; }
    public Instant getPlanExpiresAt() { return planExpiresAt; }
    public void setPlanExpiresAt(Instant planExpiresAt) { this.planExpiresAt = planExpiresAt; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getLastLoginAt() { return lastLoginAt; }
    public void setLastLoginAt(Instant lastLoginAt) { this.lastLoginAt = lastLoginAt; }
    public boolean isBlocked() { return blocked; }
    public void setBlocked(boolean blocked) { this.blocked = blocked; }
}
