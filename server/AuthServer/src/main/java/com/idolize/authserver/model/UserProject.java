package com.idolize.authserver.model;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "user_projects", indexes = {
    @Index(name = "idx_project_user_id", columnList = "user_id"),
    @Index(name = "idx_project_proj_id", columnList = "project_id")
})
public class UserProject {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "project_id", nullable = false, length = 100)
    private String projectId;

    @Column(name = "user_id", nullable = false, length = 128)
    private String userId;

    @Column(name = "name", nullable = false, length = 200)
    private String name;

    @Column(name = "description", length = 500)
    private String description;

    @Column(name = "directory", length = 100)
    private String directory;

    @Column(name = "category", length = 100)
    private String category;

    @Column(name = "starred")
    private Boolean starred = false;

    @Column(name = "workflow_count")
    private Integer workflowCount = 0;

    @Column(name = "active_count")
    private Integer activeCount = 0;

    @Column(name = "folder_path", length = 500)
    private String folderPath;

    @Column(name = "metadata_json", columnDefinition = "TEXT")
    private String metadataJson;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at")
    private Instant updatedAt;

    public UserProject() {}

    public UserProject(String projectId, String userId, String name, String description, String directory, String category, Boolean starred, Integer workflowCount, Integer activeCount, String folderPath, String metadataJson) {
        this.projectId = projectId;
        this.userId = userId;
        this.name = name;
        this.description = description;
        this.directory = directory;
        this.category = category;
        this.starred = starred != null ? starred : false;
        this.workflowCount = workflowCount != null ? workflowCount : 0;
        this.activeCount = activeCount != null ? activeCount : 0;
        this.folderPath = folderPath;
        this.metadataJson = metadataJson;
        this.createdAt = Instant.now();
        this.updatedAt = Instant.now();
    }

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) this.createdAt = Instant.now();
        if (this.updatedAt == null) this.updatedAt = Instant.now();
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public String getProjectId() { return projectId; }
    public void setProjectId(String projectId) { this.projectId = projectId; }
    public String getUserId() { return userId; }
    public void setUserId(String userId) { this.userId = userId; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getDirectory() { return directory; }
    public void setDirectory(String directory) { this.directory = directory; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public Boolean getStarred() { return starred; }
    public void setStarred(Boolean starred) { this.starred = starred; }
    public Integer getWorkflowCount() { return workflowCount; }
    public void setWorkflowCount(Integer workflowCount) { this.workflowCount = workflowCount; }
    public Integer getActiveCount() { return activeCount; }
    public void setActiveCount(Integer activeCount) { this.activeCount = activeCount; }
    public String getFolderPath() { return folderPath; }
    public void setFolderPath(String folderPath) { this.folderPath = folderPath; }
    public String getMetadataJson() { return metadataJson; }
    public void setMetadataJson(String metadataJson) { this.metadataJson = metadataJson; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
