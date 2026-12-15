package com.workly.backend.user;

import com.workly.backend.project.ProjectAccessSupport;
import com.workly.backend.security.WorklyUserPrincipal;
import com.workly.backend.user.dto.UpdateProfileRequest;
import com.workly.backend.user.dto.UserProfileDto;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public ResponseEntity<UserProfileDto> getProfile(
            @AuthenticationPrincipal WorklyUserPrincipal principal
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(userService.getProfile(userId));
    }

    @PutMapping("/me")
    public ResponseEntity<UserProfileDto> updateProfile(
            @AuthenticationPrincipal WorklyUserPrincipal principal,
            @Valid @RequestBody UpdateProfileRequest request
    ) {
        UUID userId = ProjectAccessSupport.requireAuthenticatedUserId(principal);
        return ResponseEntity.ok(userService.updateProfile(userId, request));
    }
}
