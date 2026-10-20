package com.idolize.licenseclient.controller;

import com.idolize.licenseclient.service.LicenseValidationService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/license")
@CrossOrigin(origins = "*")
public class LicenseClientController {

    private final LicenseValidationService validationService;

    public LicenseClientController(LicenseValidationService validationService) {
        this.validationService = validationService;
    }

    @PostMapping("/check")
    public ResponseEntity<Map<String, Object>> checkLicense(@RequestBody Map<String, String> request) {
        String token = request.get("accessToken");
        if (token == null || token.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of(
                    "allowed", false,
                    "reason", "Missing accessToken in request body"
            ));
        }

        Map<String, Object> result = validationService.validateWithServer(token);
        return ResponseEntity.ok(result);
    }

    @PostMapping("/cache/clear")
    public ResponseEntity<?> clearCache() {
        validationService.clearCache();
        return ResponseEntity.ok(Map.of("status", "Cache cleared"));
    }
}
