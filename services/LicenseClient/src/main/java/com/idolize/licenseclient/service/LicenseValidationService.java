package com.idolize.licenseclient.service;

import com.idolize.licenseclient.config.LicenseProperties;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class LicenseValidationService {

    private static final Logger log = LoggerFactory.getLogger(LicenseValidationService.class);

    private final LicenseProperties props;
    private final RestTemplate restTemplate;

    // In-memory cache to avoid round-tripping for every local action
    private final Map<String, CacheEntry> tokenCache = new ConcurrentHashMap<>();

    private record CacheEntry(Map<String, Object> response, long expiresAtMillis) {}

    public LicenseValidationService(LicenseProperties props) {
        this.props = props;
        this.restTemplate = new RestTemplate();
    }

    public Map<String, Object> validateWithServer(String accessToken) {
        long now = System.currentTimeMillis();
        CacheEntry cached = tokenCache.get(accessToken);
        if (cached != null && cached.expiresAtMillis() > now) {
            return cached.response();
        }

        String targetUrl = props.getAuthServerUrl() + "/api/auth/validate";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        Map<String, String> body = Map.of(
                "accessToken", accessToken,
                "internalApiKey", props.getInternalApiKey()
        );

        HttpEntity<Map<String, String>> request = new HttpEntity<>(body, headers);

        try {
            ResponseEntity<Map> response = restTemplate.postForEntity(targetUrl, request, Map.class);
            Map<String, Object> result = response.getBody();
            if (result != null && Boolean.TRUE.equals(result.get("allowed"))) {
                tokenCache.put(accessToken, new CacheEntry(result, now + (props.getCacheTtlMinutes() * 60_000L)));
            }
            return result != null ? result : Map.of("allowed", false, "reason", "Empty response from AuthServer");
        } catch (Exception e) {
            log.error("Failed to connect to central AuthServer at {}: {}", targetUrl, e.getMessage());
            return Map.of(
                    "allowed", false,
                    "reason", "License validation server unreachable. Please check your internet connection."
            );
        }
    }

    public void clearCache() {
        tokenCache.clear();
    }
}
