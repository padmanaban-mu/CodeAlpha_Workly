package com.workly.backend.dashboard;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.workly.backend.comment.Comment;
import com.workly.backend.comment.CommentRepository;
import com.workly.backend.config.CorsProperties;
import com.workly.backend.config.JwtProperties;
import com.workly.backend.exception.GlobalExceptionHandler;
import com.workly.backend.project.Project;
import com.workly.backend.project.ProjectAccessSupport;
import com.workly.backend.project.ProjectMember;
import com.workly.backend.project.ProjectMemberRepository;
import com.workly.backend.project.ProjectRepository;
import com.workly.backend.project.ProjectRole;
import com.workly.backend.project.ProjectService;
import com.workly.backend.security.AuthCookieService;
import com.workly.backend.security.CsrfController;
import com.workly.backend.security.JwtAuthenticationFilter;
import com.workly.backend.security.JwtService;
import com.workly.backend.security.SecurityConfig;
import com.workly.backend.task.Task;
import com.workly.backend.task.TaskController;
import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskRepository;
import com.workly.backend.task.TaskService;
import com.workly.backend.task.TaskStatus;
import com.workly.backend.user.User;
import com.workly.backend.user.UserController;
import com.workly.backend.user.UserRepository;
import com.workly.backend.user.UserService;
import jakarta.servlet.http.Cookie;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@WebMvcTest(controllers = {
        DashboardController.class,
        UserController.class,
        TaskController.class,
        CsrfController.class
})
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtService.class,
        AuthCookieService.class,
        ProjectAccessSupport.class,
        ProjectService.class,
        TaskService.class,
        DashboardService.class,
        UserService.class,
        GlobalExceptionHandler.class
})
@EnableConfigurationProperties({CorsProperties.class, JwtProperties.class})
@ActiveProfiles("test")
class DashboardAndProfileControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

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

    private Map<UUID, User> usersById;
    private Map<UUID, Project> projectsById;
    private Map<UUID, ProjectMember> membersById;
    private Map<UUID, Task> tasksById;
    private Map<UUID, Comment> commentsById;

    private User alice;
    private User bob;
    private User charlie;

    @BeforeEach
    void setUpInMemoryState() throws Exception {
        usersById = new ConcurrentHashMap<>();
        projectsById = new ConcurrentHashMap<>();
        membersById = new ConcurrentHashMap<>();
        tasksById = new ConcurrentHashMap<>();
        commentsById = new ConcurrentHashMap<>();

        alice = createUser("Alice Owner", "alice@workly.io", "$2a$10$secretHashAlice", "Tech Lead");
        bob = createUser("Bob Member", "bob@workly.io", "$2a$10$secretHashBob", "Developer");
        charlie = createUser("Charlie Empty", "charlie@workly.io", "$2a$10$secretHashCharlie", null);

        when(userRepository.findById(any(UUID.class)))
                .thenAnswer(inv -> Optional.ofNullable(usersById.get(inv.getArgument(0))));
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(inv -> {
            User user = inv.getArgument(0);
            invokeMethod(user, "onUpdate");
            usersById.put(user.getId(), user);
            return user;
        });

        when(projectRepository.findAllAccessibleByUserId(any(UUID.class), any(Pageable.class)))
                .thenAnswer(inv -> {
                    UUID userId = inv.getArgument(0);
                    Pageable pageable = inv.getArgument(1);
                    List<UUID> accessibleIds = membersById.values().stream()
                            .filter(pm -> pm.getUser().getId().equals(userId))
                            .map(pm -> pm.getProject().getId())
                            .distinct()
                            .toList();
                    List<Project> matched = projectsById.values().stream()
                            .filter(p -> accessibleIds.contains(p.getId()))
                            .sorted(Comparator.comparing(Project::getUpdatedAt).reversed())
                            .toList();
                    int start = (int) Math.min(pageable.getOffset(), matched.size());
                    int end = Math.min(start + pageable.getPageSize(), matched.size());
                    return new PageImpl<>(matched.subList(start, end), pageable, matched.size());
                });

        when(projectMemberRepository.findAllByUserIdAndProjectIdIn(any(UUID.class), anyCollection()))
                .thenAnswer(inv -> {
                    UUID uid = inv.getArgument(0);
                    Collection<UUID> ids = inv.getArgument(1);
                    return membersById.values().stream()
                            .filter(pm -> pm.getUser().getId().equals(uid)
                                    && ids.contains(pm.getProject().getId()))
                            .toList();
                });
        when(projectMemberRepository.countByProjectIds(anyCollection()))
                .thenAnswer(inv -> {
                    Collection<UUID> ids = inv.getArgument(0);
                    return membersById.values().stream()
                            .filter(pm -> ids.contains(pm.getProject().getId()))
                            .collect(Collectors.groupingBy(
                                    pm -> pm.getProject().getId(),
                                    Collectors.counting()
                            ))
                            .entrySet().stream()
                            .map(e -> new Object[]{e.getKey(), e.getValue()})
                            .toList();
                });

        when(taskRepository.countByProjectIdsAndStatus(anyCollection()))
                .thenAnswer(inv -> {
                    Collection<UUID> ids = inv.getArgument(0);
                    List<Object[]> rows = new ArrayList<>();
                    tasksById.values().stream()
                            .filter(t -> ids.contains(t.getProject().getId()))
                            .collect(Collectors.groupingBy(
                                    t -> t.getProject().getId(),
                                    Collectors.groupingBy(Task::getStatus, Collectors.counting())
                            ))
                            .forEach((pid, statusMap) -> statusMap.forEach(
                                    (status, count) -> rows.add(new Object[]{pid, status, count})
                            ));
                    return rows;
                });

        when(taskRepository.countAssignedTasksByUserIdGroupedByStatus(any(UUID.class)))
                .thenAnswer(inv -> {
                    UUID uid = inv.getArgument(0);
                    return tasksById.values().stream()
                            .filter(t -> t.getAssignee() != null && t.getAssignee().getId().equals(uid))
                            .filter(t -> isMember(t.getProject().getId(), uid))
                            .collect(Collectors.groupingBy(Task::getStatus, Collectors.counting()))
                            .entrySet().stream()
                            .map(e -> new Object[]{e.getKey(), e.getValue()})
                            .toList();
                });

        when(taskRepository.findAssignedTasksForUser(
                any(UUID.class), any(), any(), any(), any(Pageable.class)))
                .thenAnswer(inv -> {
                    UUID uid = inv.getArgument(0);
                    TaskStatus status = inv.getArgument(1);
                    TaskPriority priority = inv.getArgument(2);
                    LocalDate dueDate = inv.getArgument(3);
                    Pageable pageable = inv.getArgument(4);

                    List<Task> filtered = tasksById.values().stream()
                            .filter(t -> t.getAssignee() != null && t.getAssignee().getId().equals(uid))
                            .filter(t -> isMember(t.getProject().getId(), uid))
                            .filter(t -> status == null || t.getStatus() == status)
                            .filter(t -> priority == null || t.getPriority() == priority)
                            .filter(t -> dueDate == null || dueDate.equals(t.getDueDate()))
                            .sorted(Comparator
                                    .comparing(Task::getDueDate, Comparator.nullsLast(Comparator.naturalOrder()))
                                    .thenComparing(Task::getUpdatedAt, Comparator.reverseOrder()))
                            .toList();

                    int start = (int) Math.min(pageable.getOffset(), filtered.size());
                    int end = Math.min(start + pageable.getPageSize(), filtered.size());
                    return new PageImpl<>(filtered.subList(start, end), pageable, filtered.size());
                });

        when(commentRepository.countByTaskIds(anyCollection()))
                .thenAnswer(inv -> {
                    Collection<UUID> tids = inv.getArgument(0);
                    return commentsById.values().stream()
                            .filter(c -> tids.contains(c.getTask().getId()))
                            .collect(Collectors.groupingBy(
                                    c -> c.getTask().getId(),
                                    Collectors.counting()
                            ))
                            .entrySet().stream()
                            .map(e -> new Object[]{e.getKey(), e.getValue()})
                            .toList();
                });
    }

    @Test
    void dashboardReturnsUserScopedMultiProjectStatisticsAndPreviews() throws Exception {
        Project p1 = createProject("Website Relaunch", "Q1 refresh", alice, Instant.parse("2026-12-14T15:00:00Z"));
        addMember(p1, bob, ProjectRole.MEMBER);

        Project p2 = createProject("Mobile App", "Sprint 1", bob, Instant.parse("2026-12-14T16:00:00Z"));
        addMember(p2, alice, ProjectRole.MEMBER);

        Project unrelatedProject = createProject("Bob Private", "Hidden from Alice", bob, Instant.parse("2026-12-14T17:00:00Z"));

        Task t1 = createTask(p1, "Finalize hero copy", TaskStatus.IN_PROGRESS, TaskPriority.HIGH, LocalDate.of(2026, 12, 20), alice, alice);
        createTask(p2, "Review mobile spec", TaskStatus.TO_DO, TaskPriority.MEDIUM, LocalDate.of(2026, 12, 22), bob, alice);
        createTask(p1, "Old completed work", TaskStatus.COMPLETED, TaskPriority.LOW, null, alice, alice);
        createTask(p1, "Bob assigned task", TaskStatus.TO_DO, TaskPriority.HIGH, null, alice, bob);
        createTask(unrelatedProject, "Secret Bob Task", TaskStatus.TO_DO, TaskPriority.HIGH, null, bob, bob);
        addComment(t1, bob, "Looks solid");

        mockMvc.perform(get("/api/dashboard").cookie(jwtCookieFor(alice)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.accessibleProjectsCount").value(2))
                .andExpect(jsonPath("$.summary.assignedToDoCount").value(1))
                .andExpect(jsonPath("$.summary.assignedInProgressCount").value(1))
                .andExpect(jsonPath("$.summary.assignedCompletedCount").value(1))
                .andExpect(jsonPath("$.recentProjects.length()").value(2))
                .andExpect(jsonPath("$.recentProjects[0].name").value("Mobile App"))
                .andExpect(jsonPath("$.recentProjects[0].myRole").value("MEMBER"))
                .andExpect(jsonPath("$.recentProjects[1].name").value("Website Relaunch"))
                .andExpect(jsonPath("$.recentProjects[1].myRole").value("OWNER"))
                .andExpect(jsonPath("$.recentProjects[1].memberCount").value(2))
                .andExpect(jsonPath("$.recentProjects[1].totalTaskCount").value(3))
                .andExpect(jsonPath("$.recentProjects[1].completedTaskCount").value(1))
                .andExpect(jsonPath("$.assignedTasksPreview.length()").value(3))
                .andExpect(jsonPath("$.assignedTasksPreview[0].title").value("Finalize hero copy"))
                .andExpect(jsonPath("$.assignedTasksPreview[0].commentCount").value(1));
    }

    @Test
    void dashboardHandlesUserWithNoProjectsOrTasks() throws Exception {
        createProject("Alice Only", null, alice, Instant.now());

        mockMvc.perform(get("/api/dashboard").cookie(jwtCookieFor(charlie)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary.accessibleProjectsCount").value(0))
                .andExpect(jsonPath("$.summary.assignedToDoCount").value(0))
                .andExpect(jsonPath("$.summary.assignedInProgressCount").value(0))
                .andExpect(jsonPath("$.summary.assignedCompletedCount").value(0))
                .andExpect(jsonPath("$.recentProjects").isEmpty())
                .andExpect(jsonPath("$.assignedTasksPreview").isEmpty());
    }

    @Test
    void myWorkReturnsOnlyAuthenticatedUsersAssignedTasksWithFilteringAndPagination() throws Exception {
        Project p1 = createProject("Website Relaunch", null, alice, Instant.now());
        addMember(p1, bob, ProjectRole.MEMBER);
        Project p2 = createProject("Secret Project", null, bob, Instant.now());

        Task t1 = createTask(p1, "Alice High Due 20", TaskStatus.IN_PROGRESS, TaskPriority.HIGH, LocalDate.of(2026, 12, 20), alice, alice);
        createTask(p1, "Alice Low Due 25", TaskStatus.TO_DO, TaskPriority.LOW, LocalDate.of(2026, 12, 25), alice, alice);
        createTask(p1, "Bob Task", TaskStatus.IN_PROGRESS, TaskPriority.HIGH, LocalDate.of(2026, 12, 20), alice, bob);
        createTask(p2, "Bob Secret Task", TaskStatus.IN_PROGRESS, TaskPriority.HIGH, LocalDate.of(2026, 12, 20), bob, bob);
        addComment(t1, bob, "Comment 1");
        addComment(t1, alice, "Comment 2");

        mockMvc.perform(get("/api/tasks/assigned")
                        .cookie(jwtCookieFor(alice))
                        .param("status", "IN_PROGRESS")
                        .param("priority", "HIGH")
                        .param("dueDate", "2026-12-20")
                        .param("page", "0")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(t1.getId().toString()))
                .andExpect(jsonPath("$.items[0].projectName").value("Website Relaunch"))
                .andExpect(jsonPath("$.items[0].title").value("Alice High Due 20"))
                .andExpect(jsonPath("$.items[0].commentCount").value(2))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(10))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.hasNext").value(false));

        mockMvc.perform(get("/api/tasks/assigned").cookie(jwtCookieFor(charlie)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isEmpty())
                .andExpect(jsonPath("$.totalElements").value(0));

        mockMvc.perform(get("/api/tasks/assigned")
                        .cookie(jwtCookieFor(alice))
                        .param("status", "INVALID_STATUS"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));

        mockMvc.perform(get("/api/tasks/assigned")
                        .cookie(jwtCookieFor(alice))
                        .param("page", "-1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
    }

    @Test
    void userProfileGetAndUpdateNeverExposeSensitiveFields() throws Exception {
        mockMvc.perform(get("/api/users/me").cookie(jwtCookieFor(alice)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(alice.getId().toString()))
                .andExpect(jsonPath("$.fullName").value("Alice Owner"))
                .andExpect(jsonPath("$.email").value("alice@workly.io"))
                .andExpect(jsonPath("$.jobTitle").value("Tech Lead"))
                .andExpect(jsonPath("$.createdAt").isNotEmpty())
                .andExpect(jsonPath("$.updatedAt").isNotEmpty())
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());

        Cookie xsrf = fetchCsrfCookie();
        mockMvc.perform(put("/api/users/me")
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "  Alice K. Owner  ",
                                  "jobTitle": "Principal Engineer"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Alice K. Owner"))
                .andExpect(jsonPath("$.email").value("alice@workly.io"))
                .andExpect(jsonPath("$.jobTitle").value("Principal Engineer"))
                .andExpect(jsonPath("$.passwordHash").doesNotExist());

        mockMvc.perform(put("/api/users/me")
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName": "A"
                                }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.fullName").isNotEmpty());
    }

    @Test
    void unauthenticatedRequestsToDashboardMyWorkAndProfileReturn401() throws Exception {
        mockMvc.perform(get("/api/dashboard"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));

        mockMvc.perform(get("/api/tasks/assigned"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));

        mockMvc.perform(get("/api/users/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));
    }

    private boolean isMember(UUID projectId, UUID userId) {
        return membersById.values().stream()
                .anyMatch(pm -> pm.getProject().getId().equals(projectId)
                        && pm.getUser().getId().equals(userId));
    }

    private Cookie jwtCookieFor(User user) {
        return new Cookie("workly_token", jwtService.generateToken(user.getId(), user.getEmail()));
    }

    private Cookie fetchCsrfCookie() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isNoContent())
                .andReturn();
        Cookie xsrf = result.getResponse().getCookie("XSRF-TOKEN");
        assertThat(xsrf).isNotNull();
        return xsrf;
    }

    private User createUser(String fullName, String email, String passwordHash, String jobTitle)
            throws Exception {
        User user = new User(fullName, email, passwordHash, jobTitle);
        setField(user, "id", UUID.randomUUID());
        invokeMethod(user, "onCreate");
        usersById.put(user.getId(), user);
        return user;
    }

    private Project createProject(String name, String description, User owner, Instant updatedAt)
            throws Exception {
        Project project = new Project(name, description, owner);
        setField(project, "id", UUID.randomUUID());
        setField(project, "createdAt", updatedAt);
        setField(project, "updatedAt", updatedAt);
        projectsById.put(project.getId(), project);
        addMember(project, owner, ProjectRole.OWNER);
        return project;
    }

    private void addMember(Project project, User user, ProjectRole role) throws Exception {
        ProjectMember pm = new ProjectMember(project, user, role);
        setField(pm, "id", UUID.randomUUID());
        invokeMethod(pm, "onCreate");
        membersById.put(pm.getId(), pm);
    }

    private Task createTask(
            Project project,
            String title,
            TaskStatus status,
            TaskPriority priority,
            LocalDate dueDate,
            User creator,
            User assignee
    ) throws Exception {
        Task task = new Task(project, title, null, status, priority, dueDate, creator, assignee);
        setField(task, "id", UUID.randomUUID());
        invokeMethod(task, "onCreate");
        tasksById.put(task.getId(), task);
        return task;
    }

    private void addComment(Task task, User author, String content) throws Exception {
        Comment comment = new Comment(task, author, content);
        setField(comment, "id", UUID.randomUUID());
        invokeMethod(comment, "onCreate");
        commentsById.put(comment.getId(), comment);
    }

    private static void setField(Object target, String fieldName, Object value) throws Exception {
        Field field = target.getClass().getDeclaredField(fieldName);
        field.setAccessible(true);
        field.set(target, value);
    }

    private static void invokeMethod(Object target, String methodName) throws Exception {
        Method method = target.getClass().getDeclaredMethod(methodName);
        method.setAccessible(true);
        method.invoke(target);
    }
}
