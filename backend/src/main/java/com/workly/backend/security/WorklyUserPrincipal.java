package com.workly.backend.security;

import com.workly.backend.user.User;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

public class WorklyUserPrincipal implements UserDetails {

    private static final List<GrantedAuthority> DEFAULT_AUTHORITIES =
            List.of(new SimpleGrantedAuthority("ROLE_USER"));

    private final UUID id;
    private final String email;
    private final String passwordHash;

    public WorklyUserPrincipal(UUID id, String email, String passwordHash) {
        this.id = id;
        this.email = email;
        this.passwordHash = passwordHash;
    }

    public static WorklyUserPrincipal fromUser(User user) {
        return new WorklyUserPrincipal(user.getId(), user.getEmail(), user.getPasswordHash());
    }

    public static WorklyUserPrincipal fromJwt(UUID id, String email) {
        return new WorklyUserPrincipal(id, email, "");
    }

    public UUID getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return DEFAULT_AUTHORITIES;
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return email;
    }

    @Override
    public String toString() {
        return "WorklyUserPrincipal{id=" + id + ", email='" + email + "'}";
    }
}
