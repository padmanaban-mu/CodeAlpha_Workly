package com.workly.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "workly.security.jwt")
public record JwtProperties(
        String secret,
        String cookieName,
        long expirationSeconds,
        boolean cookieSecure,
        String cookieSameSite
) {
}
