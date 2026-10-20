package com.idolize.licenseclient.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "license")
public class LicenseProperties {

    private String authServerUrl = "http://localhost:8080";
    private String internalApiKey = "super-secret-internal-key-change-me";
    private int cacheTtlMinutes = 15;

    public LicenseProperties() {}

    public LicenseProperties(String authServerUrl, String internalApiKey, int cacheTtlMinutes) {
        this.authServerUrl = authServerUrl;
        this.internalApiKey = internalApiKey;
        this.cacheTtlMinutes = cacheTtlMinutes;
    }

    public String getAuthServerUrl() {
        return authServerUrl;
    }

    public void setAuthServerUrl(String authServerUrl) {
        this.authServerUrl = authServerUrl;
    }

    public String getInternalApiKey() {
        return internalApiKey;
    }

    public void setInternalApiKey(String internalApiKey) {
        this.internalApiKey = internalApiKey;
    }

    public int getCacheTtlMinutes() {
        return cacheTtlMinutes;
    }

    public void setCacheTtlMinutes(int cacheTtlMinutes) {
        this.cacheTtlMinutes = cacheTtlMinutes;
    }
}
