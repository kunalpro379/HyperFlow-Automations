package com.idolize.authserver.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "user_surveys", indexes = {
    @Index(name = "idx_survey_user_id", columnList = "user_id"),
    @Index(name = "idx_survey_email", columnList = "email")
})
public class UserSurvey {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, length = 128)
    private String userId;

    @Column(name = "email", nullable = false, length = 255)
    private String email;

    @Column(name = "full_name", length = 200)
    private String fullName;

    @Column(name = "company_name", length = 200)
    private String companyName;

    @Column(name = "role_or_title", length = 100)
    private String roleOrTitle;

    @Column(name = "team_size", length = 50)
    private String teamSize;

    @Column(name = "primary_use_case", length = 255)
    private String primaryUseCase;

    @Column(name = "target_integrations", length = 500)
    private String targetIntegrations;

    @Column(name = "experience_level", length = 50)
    private String experienceLevel;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public UserSurvey() {}

    public UserSurvey(String userId, String email, String fullName, String companyName, String roleOrTitle, String teamSize, String primaryUseCase, String targetIntegrations, String experienceLevel) {
        this.userId = userId;
        this.email = email;
        this.fullName = fullName;
        this.companyName = companyName;
        this.roleOrTitle = roleOrTitle;
        this.teamSize = teamSize;
        this.primaryUseCase = primaryUseCase;
        this.targetIntegrations = targetIntegrations;
        this.experienceLevel = experienceLevel;
        this.createdAt = Instant.now();
    }

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }

    public Long getId() { return id; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getCompanyName() { return companyName; }
    public void setCompanyName(String companyName) { this.companyName = companyName; }
    public String getRoleOrTitle() { return roleOrTitle; }
    public void setRoleOrTitle(String roleOrTitle) { this.roleOrTitle = roleOrTitle; }
    public String getTeamSize() { return teamSize; }
    public void setTeamSize(String teamSize) { this.teamSize = teamSize; }
    public String getPrimaryUseCase() { return primaryUseCase; }
    public void setPrimaryUseCase(String primaryUseCase) { this.primaryUseCase = primaryUseCase; }
    public String getTargetIntegrations() { return targetIntegrations; }
    public void setTargetIntegrations(String targetIntegrations) { this.targetIntegrations = targetIntegrations; }
    public String getExperienceLevel() { return experienceLevel; }
    public void setExperienceLevel(String experienceLevel) { this.experienceLevel = experienceLevel; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
