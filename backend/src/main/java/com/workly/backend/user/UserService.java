package com.workly.backend.user;

import com.workly.backend.exception.UnauthorizedException;
import com.workly.backend.user.dto.UpdateProfileRequest;
import com.workly.backend.user.dto.UserProfileDto;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public UserProfileDto getProfile(UUID userId) {
        User user = findUserOrThrow(userId);
        return UserProfileDto.from(user);
    }

    @Transactional
    public UserProfileDto updateProfile(UUID userId, UpdateProfileRequest request) {
        User user = findUserOrThrow(userId);
        user.setFullName(request.fullName());
        user.setJobTitle(request.jobTitle());
        User saved = userRepository.saveAndFlush(user);
        return UserProfileDto.from(saved);
    }

    private User findUserOrThrow(UUID userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException(
                        "AUTHENTICATION_REQUIRED",
                        "Authentication is required to access this resource."
                ));
    }
}
