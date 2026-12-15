package com.workly.backend.security;

import com.workly.backend.config.JwtProperties;
import java.time.Duration;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

@Service
public class AuthCookieService {

    private final JwtProperties jwtProperties;

    public AuthCookieService(JwtProperties jwtProperties) {
        this.jwtProperties = jwtProperties;
    }

    public String getCookieName() {
        return StringUtils.hasText(jwtProperties.cookieName())
                ? jwtProperties.cookieName()
                : "workly_token";
    }

    public ResponseCookie createAuthCookie(String jwt) {
        return buildCookie(jwt, Duration.ofSeconds(jwtProperties.expirationSeconds()));
    }

    public ResponseCookie clearAuthCookie() {
        return buildCookie("", Duration.ZERO);
    }

    private ResponseCookie buildCookie(String value, Duration maxAge) {
        String sameSite = StringUtils.hasText(jwtProperties.cookieSameSite())
                ? jwtProperties.cookieSameSite()
                : "Lax";
        return ResponseCookie.from(getCookieName(), value)
                .httpOnly(true)
                .secure(jwtProperties.cookieSecure())
                .sameSite(sameSite)
                .path("/")
                .maxAge(maxAge)
                .build();
    }
}
