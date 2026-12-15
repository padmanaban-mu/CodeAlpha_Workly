package com.workly.backend.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.workly.backend.config.JwtProperties;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JwtServiceTest {

    private static final String TEST_SECRET =
            "test-jwt-secret-key-for-automated-tests-only-256-bits-long";

    private JwtProperties properties(String secret, long expirationSeconds) {
        return new JwtProperties(secret, "workly_token", expirationSeconds, false, "Lax");
    }

    @Test
    void generateAndParseValidTokenReturnsSubjectAndEmail() {
        Clock fixedClock = Clock.fixed(Instant.parse("2026-12-14T10:00:00Z"), ZoneOffset.UTC);
        JwtService jwtService = new JwtService(properties(TEST_SECRET, 3600), fixedClock);
        UUID userId = UUID.randomUUID();

        String token = jwtService.generateToken(userId, "alice@workly.io");
        Optional<JwtService.JwtClaims> parsed = jwtService.parseToken(token);

        assertThat(parsed).isPresent();
        assertThat(parsed.get().userId()).isEqualTo(userId);
        assertThat(parsed.get().email()).isEqualTo("alice@workly.io");
    }

    @Test
    void parseExpiredTokenReturnsEmpty() {
        Instant issuedAt = Instant.parse("2026-12-14T10:00:00Z");
        JwtService issuer = new JwtService(
                properties(TEST_SECRET, 60),
                Clock.fixed(issuedAt, ZoneOffset.UTC)
        );
        JwtService verifier = new JwtService(
                properties(TEST_SECRET, 60),
                Clock.fixed(issuedAt.plusSeconds(120), ZoneOffset.UTC)
        );

        String expiredToken = issuer.generateToken(UUID.randomUUID(), "alice@workly.io");

        assertThat(verifier.parseToken(expiredToken)).isEmpty();
    }

    @Test
    void parseTamperedOrDifferentSecretTokenReturnsEmpty() {
        Clock clock = Clock.fixed(Instant.parse("2026-12-14T10:00:00Z"), ZoneOffset.UTC);
        JwtService serviceA = new JwtService(properties(TEST_SECRET, 3600), clock);
        JwtService serviceB = new JwtService(
                properties("another-completely-different-256-bit-secret-key-value", 3600),
                clock
        );

        String tokenFromB = serviceB.generateToken(UUID.randomUUID(), "alice@workly.io");

        assertThat(serviceA.parseToken(tokenFromB)).isEmpty();
        assertThat(serviceA.parseToken("not.a.valid.jwt")).isEmpty();
        assertThat(serviceA.parseToken("")).isEmpty();
    }

    @Test
    void constructorRejectsMissingOrShortSecret() {
        assertThatThrownBy(() -> new JwtService(properties("", 3600)))
                .isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> new JwtService(properties("too-short", 3600)))
                .isInstanceOf(IllegalStateException.class);
    }
}
