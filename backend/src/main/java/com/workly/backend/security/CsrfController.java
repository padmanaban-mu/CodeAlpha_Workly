package com.workly.backend.security;

import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class CsrfController {

    @GetMapping("/csrf")
    public ResponseEntity<Void> csrf(CsrfToken csrfToken) {
        // Accessing getToken() triggers deferred CsrfToken creation so XSRF-TOKEN cookie is sent.
        csrfToken.getToken();
        return ResponseEntity.noContent().build();
    }
}
