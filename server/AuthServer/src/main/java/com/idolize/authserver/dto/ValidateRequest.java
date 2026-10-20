package com.idolize.authserver.dto;

import jakarta.validation.constraints.NotBlank;

public class ValidateRequest {

    @NotBlank
    private String accessToken;

    @NotBlank
    private String internalApiKey;

    public ValidateRequest() {}

    public ValidateRequest(String accessToken, String internalApiKey) {
        this.accessToken = accessToken;
        this.internalApiKey = internalApiKey;
    }

    public String getAccessToken() {
        return accessToken;
    }

    public void setAccessToken(String accessToken) {
        this.accessToken = accessToken;
    }

    public String getInternalApiKey() {
        return internalApiKey;
    }

    public void setInternalApiKey(String internalApiKey) {
        this.internalApiKey = internalApiKey;
    }
}
