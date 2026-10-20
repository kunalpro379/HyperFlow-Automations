package com.idolize.authserver.controller;

import com.idolize.authserver.config.AppProperties;
import com.idolize.authserver.dto.ProvisionRequest;
import com.idolize.authserver.dto.UserStatusResponse;
import com.idolize.authserver.dto.ValidateRequest;
import com.idolize.authserver.dto.ValidateResponse;
import com.idolize.authserver.model.AppUser;
import com.idolize.authserver.model.UserProject;
import com.idolize.authserver.model.UserSurvey;
import com.idolize.authserver.repository.UserProjectRepository;
import com.idolize.authserver.repository.UserSurveyRepository;
import com.idolize.authserver.service.AuthService;
import jakarta.validation.Valid;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
public class AuthController {

    private static final Logger log = LoggerFactory.getLogger(AuthController.class);

    private final AuthService authService;
    private final AppProperties props;
    private final UserSurveyRepository surveyRepository;
    private final UserProjectRepository projectRepository;

    public AuthController(AuthService authService, AppProperties props,
                          UserSurveyRepository surveyRepository,
                          UserProjectRepository projectRepository) {
        this.authService = authService;
        this.props = props;
        this.surveyRepository = surveyRepository;
        this.projectRepository = projectRepository;
    }

    @GetMapping("/health")
    public ResponseEntity<?> health() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "AuthServer",
                "trialDays", props.getTrialDays()
        ));
    }

    @GetMapping("/auth/config")
    public ResponseEntity<?> getAuthConfig() {
        return ResponseEntity.ok(Map.of(
                "supabaseUrl", props.getSupabaseUrl(),
                "supabaseAnonKey", props.getSupabaseAnonKey(),
                "trialDays", props.getTrialDays()
        ));
    }

    @PostMapping("/auth/validate")
    public ResponseEntity<ValidateResponse> validate(@Valid @RequestBody ValidateRequest request) {
        if (!props.getInternalApiKey().equals(request.getInternalApiKey())) {
            log.warn("Unauthorized validate call: Invalid internal-api-key");
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(
                    ValidateResponse.builder()
                            .allowed(false)
                            .reason("Invalid client license/api key")
                            .build()
            );
        }

        ValidateResponse res = authService.validateAccess(request.getAccessToken());
        return ResponseEntity.ok(res);
    }

    @PostMapping("/auth/provision")
    public ResponseEntity<?> provision(@Valid @RequestBody ProvisionRequest request) {
        try {
            AppUser user = authService.provisionOrUpdate(request.getAccessToken());
            boolean surveyCompleted = surveyRepository.existsByUserId(user.getKeycloakId());

            return ResponseEntity.ok(Map.of(
                    "status", "success",
                    "userId", user.getKeycloakId(),
                    "email", user.getEmail(),
                    "trialEndsAt", user.getTrialEndsAt(),
                    "hasAccess", user.hasAccess(),
                    "surveyCompleted", surveyCompleted
            ));
        } catch (Exception e) {
            log.error("Provisioning failed: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                    "status", "error",
                    "message", e.getMessage()
            ));
        }
    }

    @GetMapping("/auth/status")
    public ResponseEntity<UserStatusResponse> status(@RequestHeader("Authorization") String authHeader) {
        String token = authHeader.replace("Bearer ", "").trim();
        return ResponseEntity.ok(authService.getUserStatus(token));
    }

    // ── Survey Endpoints ─────────────────────────────────────────

    @PostMapping("/survey")
    public ResponseEntity<?> saveSurvey(@RequestBody Map<String, Object> body) {
        try {
            String userId = (String) body.getOrDefault("userId", "anonymous");
            String email = (String) body.getOrDefault("email", "");
            String fullName = (String) body.getOrDefault("fullName", "");
            String companyName = (String) body.getOrDefault("companyName", "");
            String roleOrTitle = (String) body.getOrDefault("roleOrTitle", "");
            String teamSize = (String) body.getOrDefault("teamSize", "");
            String primaryUseCase = (String) body.getOrDefault("primaryUseCase", "");
            String targetIntegrations = (String) body.getOrDefault("targetIntegrations", "");
            String experienceLevel = (String) body.getOrDefault("experienceLevel", "");

            UserSurvey survey = new UserSurvey(
                    userId, email, fullName, companyName, roleOrTitle,
                    teamSize, primaryUseCase, targetIntegrations, experienceLevel
            );
            UserSurvey saved = surveyRepository.save(survey);
            log.info("Saved user survey for user: {} (email: {})", userId, email);

            return ResponseEntity.ok(Map.of(
                    "success", true,
                    "surveyId", saved.getId(),
                    "message", "Survey saved successfully in Supabase DB"
            ));
        } catch (Exception e) {
            log.error("Failed to save survey: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                    "success", false,
                    "error", e.getMessage()
            ));
        }
    }

    @GetMapping("/survey/{userId}")
    public ResponseEntity<?> getSurvey(@PathVariable String userId) {
        Optional<UserSurvey> survey = surveyRepository.findFirstByUserIdOrderByCreatedAtDesc(userId);
        return ResponseEntity.ok(Map.of(
                "completed", survey.isPresent(),
                "survey", survey.orElse(null)
        ));
    }

    // ── Database Projects Sync Endpoints ─────────────────────────

    @GetMapping("/db/projects")
    public ResponseEntity<?> listDbProjects(@RequestParam(required = false) String userId) {
        if (userId == null || userId.isBlank()) {
            return ResponseEntity.ok(projectRepository.findAll());
        }
        return ResponseEntity.ok(projectRepository.findByUserIdOrderByUpdatedAtDesc(userId));
    }

    @PostMapping("/db/projects/sync")
    @Transactional
    public ResponseEntity<?> syncDbProject(@RequestBody Map<String, Object> body) {
        try {
            String projectId = String.valueOf(body.getOrDefault("id", body.get("projectId")));
            String userId = String.valueOf(body.getOrDefault("userId", "default"));
            String name = String.valueOf(body.getOrDefault("name", "Untitled"));
            String description = (String) body.get("description");
            String directory = (String) body.getOrDefault("directory", "Personal");
            String category = (String) body.getOrDefault("category", "All workflows");
            Boolean starred = (Boolean) body.getOrDefault("starred", false);
            Integer workflowCount = body.get("workflowCount") != null ? ((Number) body.get("workflowCount")).intValue() : 0;
            Integer activeCount = body.get("activeCount") != null ? ((Number) body.get("activeCount")).intValue() : 0;
            String folderPath = (String) body.get("folderPath");
            String metadataJson = (String) body.get("metadataJson");

            Optional<UserProject> existing = projectRepository.findByProjectId(projectId);
            UserProject proj = existing.orElseGet(UserProject::new);
            proj.setProjectId(projectId);
            proj.setUserId(userId);
            proj.setName(name);
            proj.setDescription(description);
            proj.setDirectory(directory);
            proj.setCategory(category);
            proj.setStarred(starred);
            proj.setWorkflowCount(workflowCount);
            proj.setActiveCount(activeCount);
            proj.setFolderPath(folderPath);
            if (metadataJson != null) proj.setMetadataJson(metadataJson);

            UserProject saved = projectRepository.save(proj);
            log.info("Persisted project '{}' (id: {}) for user '{}' in Supabase DB", name, projectId, userId);

            return ResponseEntity.ok(Map.of("success", true, "project": saved));
        } catch (Exception e) {
            log.error("Failed to sync project to DB: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                    "success", false,
                    "error", e.getMessage()
            ));
        }
    }

    @DeleteMapping("/db/projects/{projectId}")
    @Transactional
    public ResponseEntity<?> deleteDbProject(@PathVariable String projectId) {
        try {
            projectRepository.deleteByProjectId(projectId);
            log.info("Deleted project id: {} from Supabase DB", projectId);
            return ResponseEntity.ok(Map.of("success", true));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of(
                    "success", false,
                    "error", e.getMessage()
            ));
        }
    }
}
