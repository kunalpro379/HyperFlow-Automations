package com.idolize.authserver.config;

import org.springframework.boot.autoconfigure.condition.ConditionalOnMissingBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;

import java.time.Instant;
import java.util.Map;

@Configuration
public class JwtConfig {

    /**
     * Fallback decoder for offline development/testing when Keycloak container is not yet started.
     * Decodes unverified tokens or standard JWT payloads gracefully.
     */
    @Bean
    @ConditionalOnMissingBean(JwtDecoder.class)
    public JwtDecoder jwtDecoder() {
        return token -> {
            try {
                // If it's a 3-part JWT, extract payload
                String[] parts = token.split("\\.");
                if (parts.length >= 2) {
                    byte[] decoded = java.util.Base64.getUrlDecoder().decode(parts[1]);
                    String json = new String(decoded, java.nio.charset.StandardCharsets.UTF_8);
                    
                    com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
                    Map<String, Object> claims = mapper.readValue(json, Map.class);
                    
                    Instant issuedAt = Instant.now();
                    Instant expiresAt = issuedAt.plusSeconds(86400 * 7);

                    return new Jwt(
                            token,
                            issuedAt,
                            expiresAt,
                            Map.of("alg", "none"),
                            claims
                    );
                }
                throw new JwtException("Malformed JWT");
            } catch (Exception e) {
                throw new JwtException("Failed to decode token: " + e.getMessage(), e);
            }
        };
    }
}
