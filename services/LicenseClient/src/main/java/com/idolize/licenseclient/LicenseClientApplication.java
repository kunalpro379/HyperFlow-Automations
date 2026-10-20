package com.idolize.licenseclient;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

@SpringBootApplication
@EnableConfigurationProperties
public class LicenseClientApplication {
    public static void main(String[] args) {
        SpringApplication.run(LicenseClientApplication.class, args);
    }
}
