package com.workly.backend.user;

import com.workly.backend.exception.ConflictException;
import com.workly.backend.exception.UnauthorizedException;
import com.workly.backend.security.JwtService;
import com.workly.backend.security.WorklyUserPrincipal;
import com.workly.backend.user.dto.LoginRequest;
import com.workly.backend.user.dto.RegisterRequest;
import com.workly.backend.user.dto.UserSummaryDto;
import java.util.UUID;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResult register(RegisterRequest request) {
        if (userRepository.existsByEmailIgnoreCase(request.email())) {
            throw new ConflictException(
                    "EMAIL_ALREADY_EXISTS",
                    "An account with this email address already exists."
            );
        }

        String passwordHash = passwordEncoder.encode(request.password());
        User user = new User(request.fullName(), request.email(), passwordHash, null);
        User savedUser = userRepository.save(user);

        String token = jwtService.generateToken(savedUser.getId(), savedUser.getEmail());
        return new AuthResult(UserSummaryDto.from(savedUser), token);
    }

    @Transactional(readOnly = true)
    public AuthResult login(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(request.email(), request.password())
        );

        WorklyUserPrincipal principal = (WorklyUserPrincipal) authentication.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new UnauthorizedException(
                        "INVALID_CREDENTIALS",
                        "Invalid email or password."
                ));

        String token = jwtService.generateToken(user.getId(), user.getEmail());
        return new AuthResult(UserSummaryDto.from(user), token);
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getCurrentUser(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException(
                        "AUTHENTICATION_REQUIRED",
                        "Authentication is required to access this resource."
                ));
        return UserSummaryDto.from(user);
    }

    public record AuthResult(UserSummaryDto user, String token) {
    }
}
