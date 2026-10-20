package com.idolize.authserver.dto;

import jakarta.validation.constraints.NotBlank;

public class ProvisionRequest {

    @NotBlank
    private String accessToken;

    public ProvisionRequest() {}

    public ProvisionRequest(String accessToken) {
        this.accessToken = accessToken;
    }

    public String getAccessToken() {
        return accessToken;
    }

    public void setAccessToken(String accessToken) {
        this.accessToken = accessToken;
    }
}
