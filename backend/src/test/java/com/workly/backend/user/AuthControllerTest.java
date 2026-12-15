package com.workly.backend.user;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.workly.backend.config.CorsProperties;
import com.workly.backend.config.JwtProperties;
import com.workly.backend.exception.GlobalExceptionHandler;
import com.workly.backend.security.AuthCookieService;
import com.workly.backend.security.CsrfController;
import com.workly.backend.security.CustomUserDetailsService;
import com.workly.backend.security.JwtAuthenticationFilter;
import com.workly.backend.security.JwtService;
import com.workly.backend.security.SecurityConfig;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.http.Cookie;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import javax.crypto.SecretKey;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@WebMvcTest(controllers = {AuthController.class, CsrfController.class})
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtService.class,
        AuthCookieService.class,
        CustomUserDetailsService.class,
        AuthService.class,
        GlobalExceptionHandler.class
})
@EnableConfigurationProperties({CorsProperties.class, JwtProperties.class})
@ActiveProfiles("test")
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtProperties jwtProperties;

    @MockitoBean
    private UserRepository userRepository;

    private Map<UUID, User> usersById;

    @BeforeEach
    void setUpInMemoryUserRepository() {
        usersById = new ConcurrentHashMap<>();

        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            if (user.getId() == null) {
                Field idField = User.class.getDeclaredField("id");
                idField.setAccessible(true);
                idField.set(user, UUID.randomUUID());
            }
            if (user.getCreatedAt() == null) {
                Method onCreate = User.class.getDeclaredMethod("onCreate");
                onCreate.setAccessible(true);
                onCreate.invoke(user);
            }
            usersById.put(user.getId(), user);
            return user;
        });

        when(userRepository.findById(any(UUID.class)))
                .thenAnswer(invocation -> Optional.ofNullable(usersById.get(invocation.getArgument(0))));

        when(userRepository.existsByEmailIgnoreCase(anyString()))
                .thenAnswer(invocation -> findByEmail(invocation.getArgument(0)).isPresent());

        when(userRepository.findByEmailIgnoreCase(anyString()))
                .thenAnswer(invocation -> findByEmail(invocation.getArgument(0)));
    }

    @Test
    void registerCreatesUserHashesPasswordAndSetsHttpOnlyJwtCookie() throws Exception {
        Cookie xsrf = fetchCsrfCookie();

        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "  Aarav Sharma  ",
                                  "email": "Aarav@Example.com",
                                  "password": "StrongPassword123!"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.fullName").value("Aarav Sharma"))
                .andExpect(jsonPath("$.email").value("aarav@example.com"))
                .andExpect(jsonPath("$.jobTitle").isEmpty())
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist())
                .andReturn();

        List<String> setCookies = result.getResponse().getHeaders(HttpHeaders.SET_COOKIE);
        String jwtCookieHeader = findCookieHeader(setCookies, "workly_token");
        assertThat(jwtCookieHeader).isNotNull();
        assertThat(jwtCookieHeader).contains("HttpOnly");
        assertThat(jwtCookieHeader).contains("Path=/");
        assertThat(jwtCookieHeader).contains("SameSite=Lax");
        assertThat(jwtCookieHeader).contains("Max-Age=86400");

        User saved = usersById.values().iterator().next();
        assertThat(saved.getPasswordHash()).isNotEqualTo("StrongPassword123!");
        assertThat(passwordEncoder.matches("StrongPassword123!", saved.getPasswordHash())).isTrue();
    }

    @Test
    void registerWithDuplicateEmailCaseInsensitiveReturns409() throws Exception {
        registerUser("Aarav Sharma", "Aarav@Example.com", "StrongPassword123!");
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(post("/api/auth/register")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Another User",
                                  "email": "  aarav@example.com ",
                                  "password": "AnotherPassword123!"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_EXISTS"))
                .andExpect(jsonPath("$.path").value("/api/auth/register"));
    }

    @Test
    void registerWithInvalidFieldsReturns400ValidationError() throws Exception {
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(post("/api/auth/register")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": " A ",
                                  "email": "not-an-email",
                                  "password": "short"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.fullName").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.email").isNotEmpty())
                .andExpect(jsonPath("$.fieldErrors.password").isNotEmpty());
    }

    @Test
    void loginWithValidCredentialsReturns200AndHttpOnlyJwtCookie() throws Exception {
        registerUser("Aarav Sharma", "aarav@example.com", "StrongPassword123!");
        Cookie xsrf = fetchCsrfCookie();

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "  AARAV@example.com ",
                                  "password": "StrongPassword123!"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Aarav Sharma"))
                .andExpect(jsonPath("$.email").value("aarav@example.com"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andReturn();

        String jwtCookieHeader = findCookieHeader(
                result.getResponse().getHeaders(HttpHeaders.SET_COOKIE),
                "workly_token"
        );
        assertThat(jwtCookieHeader).isNotNull();
        assertThat(jwtCookieHeader).contains("HttpOnly");
        assertThat(jwtCookieHeader).contains("Max-Age=86400");
    }

    @Test
    void loginWithIncorrectPasswordReturns401InvalidCredentials() throws Exception {
        registerUser("Aarav Sharma", "aarav@example.com", "StrongPassword123!");
        Cookie xsrf = fetchCsrfCookie();

        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "aarav@example.com",
                                  "password": "WrongPassword999!"
                                }
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andExpect(jsonPath("$.message").value("Invalid email or password."))
                .andReturn();

        String jwtCookieHeader = findCookieHeader(
                result.getResponse().getHeaders(HttpHeaders.SET_COOKIE),
                "workly_token"
        );
        assertThat(jwtCookieHeader).isNull();
    }

    @Test
    void meWithValidJwtCookieReturnsAuthenticatedUserSummary() throws Exception {
        Cookie jwtCookie = registerUser("Aarav Sharma", "aarav@example.com", "StrongPassword123!");

        mockMvc.perform(get("/api/auth/me").cookie(jwtCookie))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Aarav Sharma"))
                .andExpect(jsonPath("$.email").value("aarav@example.com"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.passwordHash").doesNotExist());
    }

    @Test
    void meWithoutAuthenticationReturns401() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"))
                .andExpect(jsonPath("$.path").value("/api/auth/me"));
    }

    @Test
    void meWithInvalidOrExpiredJwtCookieReturns401() throws Exception {
        mockMvc.perform(get("/api/auth/me")
                        .cookie(new Cookie("workly_token", "invalid.jwt.token")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));

        User user = new User("Expired User", "expired@example.com", "hash", null);
        userRepository.save(user);

        SecretKey key = Keys.hmacShaKeyFor(jwtProperties.secret().getBytes(StandardCharsets.UTF_8));
        Instant past = Instant.now().minusSeconds(600);
        String expiredJwt = Jwts.builder()
                .subject(user.getId().toString())
                .claim("email", user.getEmail())
                .issuedAt(Date.from(past.minusSeconds(60)))
                .expiration(Date.from(past))
                .signWith(key, Jwts.SIG.HS256)
                .compact();

        mockMvc.perform(get("/api/auth/me")
                        .cookie(new Cookie("workly_token", expiredJwt)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));
    }

    @Test
    void logoutClearsJwtCookie() throws Exception {
        Cookie jwtCookie = registerUser("Aarav Sharma", "aarav@example.com", "StrongPassword123!");
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(post("/api/auth/logout")
                        .cookie(jwtCookie, xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Signed out successfully."))
                .andExpect(header().exists(HttpHeaders.SET_COOKIE))
                .andDo(res -> {
                    String clearedHeader = findCookieHeader(
                            res.getResponse().getHeaders(HttpHeaders.SET_COOKIE),
                            "workly_token"
                    );
                    assertThat(clearedHeader).isNotNull();
                    assertThat(clearedHeader).contains("Max-Age=0");
                    assertThat(clearedHeader).contains("HttpOnly");
                    assertThat(clearedHeader).contains("Path=/");
                });
    }

    @Test
    void authPostEndpointsRejectMissingOrInvalidCsrfToken() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "Aarav Sharma",
                                  "email": "aarav@example.com",
                                  "password": "StrongPassword123!"
                                }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));

        mockMvc.perform(post("/api/auth/login")
                        .cookie(new Cookie("XSRF-TOKEN", "token-a"))
                        .header("X-XSRF-TOKEN", "token-b")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "aarav@example.com",
                                  "password": "StrongPassword123!"
                                }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));

        mockMvc.perform(post("/api/auth/logout"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));
    }

    private Optional<User> findByEmail(String email) {
        return usersById.values().stream()
                .filter(u -> u.getEmail().equalsIgnoreCase(email))
                .findFirst();
    }

    private Cookie fetchCsrfCookie() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isNoContent())
                .andReturn();
        Cookie xsrf = result.getResponse().getCookie("XSRF-TOKEN");
        assertThat(xsrf).isNotNull();
        return xsrf;
    }

    private Cookie registerUser(String fullName, String email, String password) throws Exception {
        Cookie xsrf = fetchCsrfCookie();
        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .cookie(xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "%s",
                                  "email": "%s",
                                  "password": "%s"
                                }
                                """.formatted(fullName, email, password)))
                .andExpect(status().isCreated())
                .andReturn();
        Cookie authCookie = result.getResponse().getCookie("workly_token");
        assertThat(authCookie).isNotNull();
        return authCookie;
    }

    private static String findCookieHeader(List<String> setCookieHeaders, String cookieName) {
        for (String header : setCookieHeaders) {
            if (header.startsWith(cookieName + "=")) {
                return header;
            }
        }
        return null;
    }
}
