package com.idolize.authserver.service;

import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.stereotype.Service;

@Service
public class TokenVerifier {

    private final JwtDecoder jwtDecoder;

    public TokenVerifier(JwtDecoder jwtDecoder) {
        this.jwtDecoder = jwtDecoder;
    }

    public Jwt verify(String rawToken) {
        return jwtDecoder.decode(rawToken);
    }

    public String extractSubject(Jwt jwt) {
        return jwt.getSubject();
    }

    public String extractEmail(Jwt jwt) {
        return jwt.getClaimAsString("email");
    }

    public String extractUsername(Jwt jwt) {
        return jwt.getClaimAsString("preferred_username");
    }

    public String extractDisplayName(Jwt jwt) {
        return jwt.getClaimAsString("name");
    }

    public String extractIdentityProvider(Jwt jwt) {
        Object idp = jwt.getClaim("identity_provider");
        if (idp != null) return idp.toString();

        Object amr = jwt.getClaim("amr");
        if (amr instanceof Iterable<?> list) {
            for (Object val : list) {
                String s = val.toString().toLowerCase();
                if (s.contains("google")) return "google";
                if (s.contains("github")) return "github";
            }
        }
        return "local";
    }
}
