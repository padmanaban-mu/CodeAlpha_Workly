package com.workly.backend.user;

import com.workly.backend.exception.UnauthorizedException;
import com.workly.backend.security.AuthCookieService;
import com.workly.backend.security.WorklyUserPrincipal;
import com.workly.backend.user.AuthService.AuthResult;
import com.workly.backend.user.dto.LoginRequest;
import com.workly.backend.user.dto.LogoutResponse;
import com.workly.backend.user.dto.RegisterRequest;
import com.workly.backend.user.dto.UserSummaryDto;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final AuthCookieService authCookieService;

    public AuthController(AuthService authService, AuthCookieService authCookieService) {
        this.authService = authService;
        this.authCookieService = authCookieService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserSummaryDto> register(@Valid @RequestBody RegisterRequest request) {
        AuthResult result = authService.register(request);
        ResponseCookie cookie = authCookieService.createAuthCookie(result.token());
        return ResponseEntity.status(HttpStatus.CREATED)
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(result.user());
    }

    @PostMapping("/login")
    public ResponseEntity<UserSummaryDto> login(@Valid @RequestBody LoginRequest request) {
        AuthResult result = authService.login(request);
        ResponseCookie cookie = authCookieService.createAuthCookie(result.token());
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie.toString())
                .body(result.user());
    }

    @PostMapping("/logout")
    public ResponseEntity<LogoutResponse> logout() {
        ResponseCookie clearedCookie = authCookieService.clearAuthCookie();
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, clearedCookie.toString())
                .body(new LogoutResponse("Signed out successfully."));
    }

    @GetMapping("/me")
    public ResponseEntity<UserSummaryDto> me(@AuthenticationPrincipal WorklyUserPrincipal principal) {
        if (principal == null) {
            throw new UnauthorizedException(
                    "AUTHENTICATION_REQUIRED",
                    "Authentication is required to access this resource."
            );
        }
        return ResponseEntity.ok(authService.getCurrentUser(principal.getId()));
    }
}
