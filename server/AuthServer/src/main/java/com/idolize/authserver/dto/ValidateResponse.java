package com.idolize.authserver.dto;

public class ValidateResponse {
    private boolean allowed;        // can the user access the app?
    private String  userId;         // Keycloak sub
    private String  email;
    private String  username;
    private String  plan;           // TRIAL / FREE / PRO / ENTERPRISE
    private boolean trialActive;
    private long    trialDaysLeft;
    private String  reason;         // why blocked, if allowed=false

    public ValidateResponse() {}

    public ValidateResponse(boolean allowed, String userId, String email, String username, String plan, boolean trialActive, long trialDaysLeft, String reason) {
        this.allowed = allowed;
        this.userId = userId;
        this.email = email;
        this.username = username;
        this.plan = plan;
        this.trialActive = trialActive;
        this.trialDaysLeft = trialDaysLeft;
        this.reason = reason;
    }

    public static Builder builder() {
        return new Builder();
    }

    public static class Builder {
        private boolean allowed;
        private String userId;
        private String email;
        private String username;
        private String plan;
        private boolean trialActive;
        private long trialDaysLeft;
        private String reason;

        public Builder allowed(boolean allowed) { this.allowed = allowed; return this; }
        public Builder userId(String userId) { this.userId = userId; return this; }
        public Builder email(String email) { this.email = email; return this; }
        public Builder username(String username) { this.username = username; return this; }
        public Builder plan(String plan) { this.plan = plan; return this; }
        public Builder trialActive(boolean trialActive) { this.trialActive = trialActive; return this; }
        public Builder trialDaysLeft(long trialDaysLeft) { this.trialDaysLeft = trialDaysLeft; return this; }
        public Builder reason(String reason) { this.reason = reason; return this; }

        public ValidateResponse build() {
            return new ValidateResponse(allowed, userId, email, username, plan, trialActive, trialDaysLeft, reason);
        }
    }

    public boolean isAllowed() { return allowed; }
    public void setAllowed(boolean allowed) { this.allowed = allowed; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }
    public String getPlan() { return plan; }
    public void setPlan(String plan) { this.plan = plan; }
    public boolean isTrialActive() { return trialActive; }
    public void setTrialActive(boolean trialActive) { this.trialActive = trialActive; }
    public long getTrialDaysLeft() { return trialDaysLeft; }
    public void setTrialDaysLeft(long trialDaysLeft) { this.trialDaysLeft = trialDaysLeft; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
}
