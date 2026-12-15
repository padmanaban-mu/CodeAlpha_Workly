package com.workly.backend;

import static org.assertj.core.api.Assertions.assertThat;

import com.workly.backend.comment.CommentRepository;
import com.workly.backend.config.CorsProperties;
import com.workly.backend.config.JwtProperties;
import com.workly.backend.exception.GlobalExceptionHandler;
import com.workly.backend.project.ProjectMemberRepository;
import com.workly.backend.project.ProjectRepository;
import com.workly.backend.security.CsrfController;
import com.workly.backend.task.TaskRepository;
import com.workly.backend.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.ApplicationContext;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest
@ActiveProfiles("test")
class WorklyBackendApplicationTests {

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private ProjectRepository projectRepository;

    @MockitoBean
    private ProjectMemberRepository projectMemberRepository;

    @MockitoBean
    private TaskRepository taskRepository;

    @MockitoBean
    private CommentRepository commentRepository;

    @Autowired
    private ApplicationContext applicationContext;

    @Autowired
    private CorsProperties corsProperties;

    @Autowired
    private JwtProperties jwtProperties;

    @Test
    void contextLoadsWithoutDatabaseConnection() {
        assertThat(applicationContext.getBean(SecurityFilterChain.class)).isNotNull();
        assertThat(applicationContext.getBean(PasswordEncoder.class)).isNotNull();
        assertThat(applicationContext.getBean(CsrfController.class)).isNotNull();
        assertThat(applicationContext.getBean(GlobalExceptionHandler.class)).isNotNull();
    }

    @Test
    void configurationPropertiesAreBound() {
        assertThat(corsProperties.allowedOrigins()).containsExactly("http://localhost:5173");
        assertThat(jwtProperties.cookieName()).isEqualTo("workly_token");
        assertThat(jwtProperties.expirationSeconds()).isEqualTo(86400L);
        assertThat(jwtProperties.cookieSecure()).isFalse();
        assertThat(jwtProperties.cookieSameSite()).isEqualTo("Lax");
    }
}
