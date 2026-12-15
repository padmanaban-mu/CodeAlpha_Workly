package com.workly.backend.comment;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.workly.backend.config.CorsProperties;
import com.workly.backend.config.JwtProperties;
import com.workly.backend.exception.GlobalExceptionHandler;
import com.workly.backend.project.Project;
import com.workly.backend.project.ProjectAccessSupport;
import com.workly.backend.project.ProjectMember;
import com.workly.backend.project.ProjectMemberRepository;
import com.workly.backend.project.ProjectRepository;
import com.workly.backend.project.ProjectRole;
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
import jakarta.servlet.http.Cookie;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.Instant;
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

@WebMvcTest(controllers = {CommentController.class, TaskController.class, CsrfController.class})
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtService.class,
        AuthCookieService.class,
        ProjectAccessSupport.class,
        CommentService.class,
        TaskService.class,
        GlobalExceptionHandler.class
})
@EnableConfigurationProperties({CorsProperties.class, JwtProperties.class})
@ActiveProfiles("test")
class CommentControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private ProjectRepository projectRepository;

    @MockitoBean
    private ProjectMemberRepository projectMemberRepository;

    @MockitoBean
    private TaskRepository taskRepository;

    @MockitoBean
    private CommentRepository commentRepository;

    private Map<UUID, Project> projectsById;
    private Map<UUID, ProjectMember> membersById;
    private Map<UUID, Task> tasksById;
    private Map<UUID, Comment> commentsById;

    private User alice;
    private User bob;
    private User dave;
    private User charlie;
    private Project projectA;
    private Project projectB;
    private Task taskA;
    private Task taskB;

    @BeforeEach
    void setUpInMemoryState() throws Exception {
        projectsById = new ConcurrentHashMap<>();
        membersById = new ConcurrentHashMap<>();
        tasksById = new ConcurrentHashMap<>();
        commentsById = new ConcurrentHashMap<>();

        alice = createUser("Alice Owner", "alice@workly.io");
        bob = createUser("Bob Member", "bob@workly.io");
        dave = createUser("Dave Member", "dave@workly.io");
        charlie = createUser("Charlie Outsider", "charlie@workly.io");

        projectA = createProject("Project Alpha", alice);
        addMember(projectA, bob, ProjectRole.MEMBER);
        addMember(projectA, dave, ProjectRole.MEMBER);

        projectB = createProject("Project Beta", charlie);

        taskA = createTask(projectA, "Alpha Task", alice);
        taskB = createTask(projectB, "Beta Task", charlie);

        when(projectRepository.findById(any(UUID.class)))
                .thenAnswer(inv -> Optional.ofNullable(projectsById.get(inv.getArgument(0))));

        when(projectMemberRepository.findByProjectIdAndUserId(any(UUID.class), any(UUID.class)))
                .thenAnswer(inv -> {
                    UUID pid = inv.getArgument(0);
                    UUID uid = inv.getArgument(1);
                    return membersById.values().stream()
                            .filter(pm -> pm.getProject().getId().equals(pid)
                                    && pm.getUser().getId().equals(uid))
                            .findFirst();
                });

        when(projectMemberRepository.findAllByProjectIdAndUserIdIn(any(UUID.class), anyCollection()))
                .thenAnswer(inv -> {
                    UUID pid = inv.getArgument(0);
                    Collection<UUID> uids = inv.getArgument(1);
                    return membersById.values().stream()
                            .filter(pm -> pm.getProject().getId().equals(pid)
                                    && uids.contains(pm.getUser().getId()))
                            .toList();
                });

        when(taskRepository.findByIdWithDetails(any(UUID.class)))
                .thenAnswer(inv -> Optional.ofNullable(tasksById.get(inv.getArgument(0))));
        when(taskRepository.findByProjectIdWithFilters(any(), any(), any(), any(), any(Pageable.class)))
                .thenAnswer(inv -> {
                    UUID pid = inv.getArgument(0);
                    Pageable pageable = inv.getArgument(4);
                    List<Task> list = tasksById.values().stream()
                            .filter(t -> t.getProject().getId().equals(pid))
                            .toList();
                    return new PageImpl<>(list, pageable, list.size());
                });

        when(commentRepository.save(any(Comment.class))).thenAnswer(inv -> saveComment(inv.getArgument(0)));
        when(commentRepository.findByIdWithDetails(any(UUID.class)))
                .thenAnswer(inv -> Optional.ofNullable(commentsById.get(inv.getArgument(0))));
        when(commentRepository.findByTaskIdWithAuthor(any(UUID.class), any(Pageable.class)))
                .thenAnswer(inv -> {
                    UUID tid = inv.getArgument(0);
                    Pageable pageable = inv.getArgument(1);
                    List<Comment> matched = commentsById.values().stream()
                            .filter(c -> c.getTask().getId().equals(tid))
                            .sorted(Comparator.comparing(Comment::getCreatedAt))
                            .toList();
                    int start = (int) Math.min(pageable.getOffset(), matched.size());
                    int end = Math.min(start + pageable.getPageSize(), matched.size());
                    return new PageImpl<>(matched.subList(start, end), pageable, matched.size());
                });
        when(commentRepository.countByTaskId(any(UUID.class)))
                .thenAnswer(inv -> {
                    UUID tid = inv.getArgument(0);
                    return commentsById.values().stream()
                            .filter(c -> c.getTask().getId().equals(tid))
                            .count();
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
        doAnswer(inv -> {
            Comment c = inv.getArgument(0);
            commentsById.remove(c.getId());
            return null;
        }).when(commentRepository).delete(any(Comment.class));
    }

    @Test
    void createAndListCommentsUpdateTaskCommentCounts() throws Exception {
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(post("/api/tasks/" + taskA.getId() + "/comments")
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "content": "  Initial review note  " }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.taskId").value(taskA.getId().toString()))
                .andExpect(jsonPath("$.content").value("Initial review note"))
                .andExpect(jsonPath("$.author.id").value(alice.getId().toString()))
                .andExpect(jsonPath("$.author.fullName").value("Alice Owner"))
                .andExpect(jsonPath("$.author.role").value("OWNER"))
                .andExpect(jsonPath("$.canDelete").value(true))
                .andExpect(jsonPath("$.createdAt").isNotEmpty());

        mockMvc.perform(post("/api/tasks/" + taskA.getId() + "/comments")
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "content": "Follow-up from Bob" }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.author.role").value("MEMBER"))
                .andExpect(jsonPath("$.canDelete").value(true));

        mockMvc.perform(get("/api/tasks/" + taskA.getId() + "/comments")
                        .cookie(jwtCookieFor(bob)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(2))
                .andExpect(jsonPath("$.items[0].content").value("Initial review note"))
                .andExpect(jsonPath("$.items[0].canDelete").value(false))
                .andExpect(jsonPath("$.items[1].content").value("Follow-up from Bob"))
                .andExpect(jsonPath("$.items[1].canDelete").value(true))
                .andExpect(jsonPath("$.size").value(50))
                .andExpect(jsonPath("$.totalElements").value(2));

        mockMvc.perform(get("/api/tasks/" + taskA.getId()).cookie(jwtCookieFor(bob)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.commentCount").value(2));

        mockMvc.perform(get("/api/projects/" + projectA.getId() + "/tasks")
                        .cookie(jwtCookieFor(bob)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].commentCount").value(2));
    }

    @Test
    void deleteCommentEnforcesAuthorAndOwnerPermissionsAndUpdatesCount() throws Exception {
        Comment aliceComment = addComment(taskA, alice, "Alice note", Instant.parse("2026-12-14T10:00:00Z"));
        Comment bobComment = addComment(taskA, bob, "Bob note", Instant.parse("2026-12-14T10:01:00Z"));
        Comment daveComment = addComment(taskA, dave, "Dave note", Instant.parse("2026-12-14T10:02:00Z"));
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(delete("/api/comments/" + daveComment.getId())
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(delete("/api/comments/" + bobComment.getId())
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isNoContent());

        mockMvc.perform(delete("/api/comments/" + daveComment.getId())
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isNoContent());

        assertThat(commentsById).containsOnlyKeys(aliceComment.getId());

        mockMvc.perform(get("/api/tasks/" + taskA.getId()).cookie(jwtCookieFor(alice)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.commentCount").value(1));
    }

    @Test
    void nonMemberAndCrossProjectAndMissingResourceAreHandledCorrectly() throws Exception {
        Comment betaComment = addComment(taskB, charlie, "Beta note", Instant.now());
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(get("/api/tasks/" + taskA.getId() + "/comments")
                        .cookie(jwtCookieFor(charlie)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(post("/api/tasks/" + taskA.getId() + "/comments")
                        .cookie(jwtCookieFor(charlie), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "content": "Outsider comment" }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(delete("/api/comments/" + betaComment.getId())
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(get("/api/tasks/" + UUID.randomUUID() + "/comments")
                        .cookie(jwtCookieFor(alice)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));

        mockMvc.perform(delete("/api/comments/" + UUID.randomUUID())
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));
    }

    @Test
    void validationAuthAndCsrfAreEnforcedOnCommentEndpoints() throws Exception {
        Comment aliceComment = addComment(taskA, alice, "Valid comment", Instant.now());
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(post("/api/tasks/" + taskA.getId() + "/comments")
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "content": "   " }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.content").isNotEmpty());

        mockMvc.perform(post("/api/tasks/" + taskA.getId() + "/comments")
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":\"" + "a".repeat(2001) + "\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.content").isNotEmpty());

        mockMvc.perform(get("/api/tasks/" + taskA.getId() + "/comments"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));

        mockMvc.perform(post("/api/tasks/" + taskA.getId() + "/comments")
                        .cookie(jwtCookieFor(alice))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "content": "No CSRF" }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));

        mockMvc.perform(delete("/api/comments/" + aliceComment.getId())
                        .cookie(jwtCookieFor(alice)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));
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

    private User createUser(String fullName, String email) throws Exception {
        User user = new User(fullName, email, "hash", null);
        setField(user, "id", UUID.randomUUID());
        invokeMethod(user, "onCreate");
        return user;
    }

    private Project createProject(String name, User owner) throws Exception {
        Project project = new Project(name, null, owner);
        setField(project, "id", UUID.randomUUID());
        invokeMethod(project, "onCreate");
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

    private Task createTask(Project project, String title, User creator) throws Exception {
        Task task = new Task(
                project,
                title,
                null,
                TaskStatus.TO_DO,
                TaskPriority.MEDIUM,
                null,
                creator,
                null
        );
        setField(task, "id", UUID.randomUUID());
        invokeMethod(task, "onCreate");
        tasksById.put(task.getId(), task);
        return task;
    }

    private Comment saveComment(Comment comment) throws Exception {
        if (comment.getId() == null) {
            setField(comment, "id", UUID.randomUUID());
            invokeMethod(comment, "onCreate");
        }
        commentsById.put(comment.getId(), comment);
        return comment;
    }

    private Comment addComment(Task task, User author, String content, Instant createdAt) throws Exception {
        Comment comment = new Comment(task, author, content);
        setField(comment, "id", UUID.randomUUID());
        setField(comment, "createdAt", createdAt);
        commentsById.put(comment.getId(), comment);
        return comment;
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
