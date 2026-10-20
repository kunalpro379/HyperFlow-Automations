package com.idolize.authserver.dto;

import java.time.Instant;

public class UserStatusResponse {
    private String  keycloakId;
    private String  email;
    private String  username;
    private String  displayName;
    private String  identityProvider;
    private String  plan;
    private boolean trialActive;
    private long    trialDaysLeft;
    private Instant trialEndsAt;
    private boolean hasAccess;
    private boolean blocked;
    private Instant createdAt;
    private Instant lastLoginAt;

    public UserStatusResponse() {}

    public UserStatusResponse(String keycloakId, String email, String username, String displayName, String identityProvider, String plan, boolean trialActive, long trialDaysLeft, Instant trialEndsAt, boolean hasAccess, boolean blocked, Instant createdAt, Instant lastLoginAt) {
        this.keycloakId = keycloakId;
        this.email = email;
        this.username = username;
        this.displayName = displayName;
        this.identityProvider = identityProvider;
        this.plan = plan;
        this.trialActive = trialActive;
        this.trialDaysLeft = trialDaysLeft;
        this.trialEndsAt = trialEndsAt;
        this.hasAccess = hasAccess;
        this.blocked = blocked;
        this.createdAt = createdAt;
        this.lastLoginAt = lastLoginAt;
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
        private String plan;
        private boolean trialActive;
        private long trialDaysLeft;
        private Instant trialEndsAt;
        private boolean hasAccess;
        private boolean blocked;
        private Instant createdAt;
        private Instant lastLoginAt;

        public Builder keycloakId(String keycloakId) { this.keycloakId = keycloakId; return this; }
        public Builder email(String email) { this.email = email; return this; }
        public Builder username(String username) { this.username = username; return this; }
        public Builder displayName(String displayName) { this.displayName = displayName; return this; }
        public Builder identityProvider(String identityProvider) { this.identityProvider = identityProvider; return this; }
        public Builder plan(String plan) { this.plan = plan; return this; }
        public Builder trialActive(boolean trialActive) { this.trialActive = trialActive; return this; }
        public Builder trialDaysLeft(long trialDaysLeft) { this.trialDaysLeft = trialDaysLeft; return this; }
        public Builder trialEndsAt(Instant trialEndsAt) { this.trialEndsAt = trialEndsAt; return this; }
        public Builder hasAccess(boolean hasAccess) { this.hasAccess = hasAccess; return this; }
        public Builder blocked(boolean blocked) { this.blocked = blocked; return this; }
        public Builder createdAt(Instant createdAt) { this.createdAt = createdAt; return this; }
        public Builder lastLoginAt(Instant lastLoginAt) { this.lastLoginAt = lastLoginAt; return this; }

        public UserStatusResponse build() {
            return new UserStatusResponse(keycloakId, email, username, displayName, identityProvider, plan, trialActive, trialDaysLeft, trialEndsAt, hasAccess, blocked, createdAt, lastLoginAt);
        }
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
    public String getPlan() { return plan; }
    public void setPlan(String plan) { this.plan = plan; }
    public boolean isTrialActive() { return trialActive; }
    public void setTrialActive(boolean trialActive) { this.trialActive = trialActive; }
    public long getTrialDaysLeft() { return trialDaysLeft; }
    public void setTrialDaysLeft(long trialDaysLeft) { this.trialDaysLeft = trialDaysLeft; }
    public Instant getTrialEndsAt() { return trialEndsAt; }
    public void setTrialEndsAt(Instant trialEndsAt) { this.trialEndsAt = trialEndsAt; }
    public boolean isHasAccess() { return hasAccess; }
    public void setHasAccess(boolean hasAccess) { this.hasAccess = hasAccess; }
    public boolean isBlocked() { return blocked; }
    public void setBlocked(boolean blocked) { this.blocked = blocked; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getLastLoginAt() { return lastLoginAt; }
    public void setLastLoginAt(Instant lastLoginAt) { this.lastLoginAt = lastLoginAt; }
}
