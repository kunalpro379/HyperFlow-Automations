package com.idolize.authserver.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.util.List;

@Configuration
@ConfigurationProperties(prefix = "app")
public class AppProperties {

    /** Free trial duration in days (default: 7) */
    private int trialDays = 7;

    /** Shared secret for internal service-to-service validation calls */
    private String internalApiKey = "super-secret-internal-key-change-me";

    private String supabaseUrl = "https://evpbiehpdhmxhewgfetw.supabase.co";
    private String supabaseAnonKey = "";

    private Cors cors = new Cors();

    public AppProperties() {}

    public String getSupabaseUrl() {
        return supabaseUrl;
    }

    public void setSupabaseUrl(String supabaseUrl) {
        this.supabaseUrl = supabaseUrl;
    }

    public String getSupabaseAnonKey() {
        return supabaseAnonKey;
    }

    public void setSupabaseAnonKey(String supabaseAnonKey) {
        this.supabaseAnonKey = supabaseAnonKey;
    }

    public int getTrialDays() {
        return trialDays;
    }

    public void setTrialDays(int trialDays) {
        this.trialDays = trialDays;
    }

    public String getInternalApiKey() {
        return internalApiKey;
    }

    public void setInternalApiKey(String internalApiKey) {
        this.internalApiKey = internalApiKey;
    }

    public Cors getCors() {
        return cors;
    }

    public void setCors(Cors cors) {
        this.cors = cors;
    }

    public static class Cors {
        private List<String> allowedOrigins = List.of("*");

        public Cors() {}

        public List<String> getAllowedOrigins() {
            return allowedOrigins;
        }

        public void setAllowedOrigins(List<String> allowedOrigins) {
            this.allowedOrigins = allowedOrigins;
        }
    }
}
