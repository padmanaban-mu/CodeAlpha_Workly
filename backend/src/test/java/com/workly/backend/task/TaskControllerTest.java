package com.workly.backend.task;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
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
import com.workly.backend.security.AuthCookieService;
import com.workly.backend.security.CsrfController;
import com.workly.backend.security.JwtAuthenticationFilter;
import com.workly.backend.security.JwtService;
import com.workly.backend.security.SecurityConfig;
import com.workly.backend.user.User;
import jakarta.servlet.http.Cookie;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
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

@WebMvcTest(controllers = {TaskController.class, CsrfController.class})
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtService.class,
        AuthCookieService.class,
        ProjectAccessSupport.class,
        TaskService.class,
        GlobalExceptionHandler.class
})
@EnableConfigurationProperties({CorsProperties.class, JwtProperties.class})
@ActiveProfiles("test")
class TaskControllerTest {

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
    private User charlie;
    private Project projectA;
    private Project projectB;

    @BeforeEach
    void setUpInMemoryState() throws Exception {
        projectsById = new ConcurrentHashMap<>();
        membersById = new ConcurrentHashMap<>();
        tasksById = new ConcurrentHashMap<>();
        commentsById = new ConcurrentHashMap<>();

        alice = createUser("Alice Owner", "alice@workly.io");
        bob = createUser("Bob Member", "bob@workly.io");
        charlie = createUser("Charlie Other", "charlie@workly.io");

        projectA = createProject("Project Alpha", alice);
        addMember(projectA, bob, ProjectRole.MEMBER);

        projectB = createProject("Project Beta", charlie);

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

        when(taskRepository.save(any(Task.class))).thenAnswer(inv -> saveTask(inv.getArgument(0)));
        when(taskRepository.saveAndFlush(any(Task.class))).thenAnswer(inv -> saveTask(inv.getArgument(0)));
        when(taskRepository.findByIdWithDetails(any(UUID.class)))
                .thenAnswer(inv -> Optional.ofNullable(tasksById.get(inv.getArgument(0))));
        doAnswer(inv -> {
            Task task = inv.getArgument(0);
            UUID tid = task.getId();
            tasksById.remove(tid);
            commentsById.values().removeIf(c -> c.getTask().getId().equals(tid));
            return null;
        }).when(taskRepository).delete(any(Task.class));

        when(taskRepository.findByProjectIdWithFilters(any(), any(), any(), any(), any(Pageable.class)))
                .thenAnswer(inv -> {
                    UUID pid = inv.getArgument(0);
                    TaskStatus status = inv.getArgument(1);
                    TaskPriority priority = inv.getArgument(2);
                    UUID assigneeId = inv.getArgument(3);
                    Pageable pageable = inv.getArgument(4);

                    List<Task> filtered = tasksById.values().stream()
                            .filter(t -> t.getProject().getId().equals(pid))
                            .filter(t -> status == null || t.getStatus() == status)
                            .filter(t -> priority == null || t.getPriority() == priority)
                            .filter(t -> assigneeId == null
                                    || (t.getAssignee() != null && t.getAssignee().getId().equals(assigneeId)))
                            .sorted(Comparator.comparing(Task::getCreatedAt).reversed())
                            .toList();

                    int start = (int) Math.min(pageable.getOffset(), filtered.size());
                    int end = Math.min(start + pageable.getPageSize(), filtered.size());
                    return new PageImpl<>(filtered.subList(start, end), pageable, filtered.size());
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
                    Collection<UUID> ids = inv.getArgument(0);
                    return commentsById.values().stream()
                            .filter(c -> ids.contains(c.getTask().getId()))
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
    void createTaskByMemberSucceedsWithDefaultsAndAssigneeValidation() throws Exception {
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(post("/api/projects/" + projectA.getId() + "/tasks")
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "  Implement Task APIs  ",
                                  "description": "Follow Phase 4.6 contract",
                                  "dueDate": "2026-12-22",
                                  "assigneeId": "%s"
                                }
                                """.formatted(bob.getId())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.projectId").value(projectA.getId().toString()))
                .andExpect(jsonPath("$.projectName").value("Project Alpha"))
                .andExpect(jsonPath("$.title").value("Implement Task APIs"))
                .andExpect(jsonPath("$.status").value("TO_DO"))
                .andExpect(jsonPath("$.priority").value("MEDIUM"))
                .andExpect(jsonPath("$.dueDate").value("2026-12-22"))
                .andExpect(jsonPath("$.createdBy.id").value(bob.getId().toString()))
                .andExpect(jsonPath("$.assignee.id").value(bob.getId().toString()))
                .andExpect(jsonPath("$.commentCount").value(0))
                .andExpect(jsonPath("$.canDelete").value(true));
    }

    @Test
    void createTaskByNonMemberAndAssigningNonMemberAreRejected() throws Exception {
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(post("/api/projects/" + projectA.getId() + "/tasks")
                        .cookie(jwtCookieFor(charlie), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "title": "Unauthorized Task" }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(post("/api/projects/" + projectA.getId() + "/tasks")
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Invalid Assignee Task",
                                  "assigneeId": "%s"
                                }
                                """.formatted(charlie.getId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_OPERATION"));
    }

    @Test
    void listProjectTasksSupportsFilteringPaginationAndScopesToProject() throws Exception {
        Task t1 = createTask(projectA, "Alpha High Bob", TaskStatus.IN_PROGRESS, TaskPriority.HIGH, alice, bob);
        createTask(projectA, "Alpha Low Unassigned", TaskStatus.TO_DO, TaskPriority.LOW, bob, null);
        createTask(projectB, "Beta Task", TaskStatus.IN_PROGRESS, TaskPriority.HIGH, charlie, charlie);
        addComment(t1, alice, "First comment");

        mockMvc.perform(get("/api/projects/" + projectA.getId() + "/tasks")
                        .cookie(jwtCookieFor(bob))
                        .param("status", "IN_PROGRESS")
                        .param("priority", "HIGH")
                        .param("assigneeId", bob.getId().toString()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(t1.getId().toString()))
                .andExpect(jsonPath("$.items[0].title").value("Alpha High Bob"))
                .andExpect(jsonPath("$.items[0].commentCount").value(1))
                .andExpect(jsonPath("$.size").value(50))
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/api/projects/" + projectA.getId() + "/tasks")
                        .cookie(jwtCookieFor(charlie)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
    }

    @Test
    void retrievePutPatchStatusAndAssignmentTransitionsWorkAsSpecified() throws Exception {
        Task task = createTask(projectA, "Initial Task", TaskStatus.TO_DO, TaskPriority.LOW, alice, null);
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(get("/api/tasks/" + task.getId()).cookie(jwtCookieFor(bob)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.canDelete").value(false));

        mockMvc.perform(patch("/api/tasks/" + task.getId())
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "priority": "HIGH",
                                  "assigneeId": "%s"
                                }
                                """.formatted(bob.getId())))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Initial Task"))
                .andExpect(jsonPath("$.priority").value("HIGH"))
                .andExpect(jsonPath("$.assignee.id").value(bob.getId().toString()));

        mockMvc.perform(patch("/api/tasks/" + task.getId() + "/status")
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "status": "COMPLETED" }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("COMPLETED"));

        mockMvc.perform(patch("/api/tasks/" + task.getId())
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "assigneeId": null }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assignee").isEmpty());

        mockMvc.perform(put("/api/tasks/" + task.getId())
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "title": "Replaced Title",
                                  "description": "Replaced description",
                                  "status": "IN_PROGRESS",
                                  "priority": "MEDIUM"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Replaced Title"))
                .andExpect(jsonPath("$.description").value("Replaced description"))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.priority").value("MEDIUM"))
                .andExpect(jsonPath("$.dueDate").isEmpty())
                .andExpect(jsonPath("$.assignee").isEmpty());

        mockMvc.perform(patch("/api/tasks/" + task.getId())
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "assigneeId": "%s" }
                                """.formatted(charlie.getId())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_OPERATION"));
    }

    @Test
    void deleteTaskEnforcesCreatorAndOwnerPermissions() throws Exception {
        Task aliceTask = createTask(projectA, "Alice Task", TaskStatus.TO_DO, TaskPriority.MEDIUM, alice, null);
        Task bobTask = createTask(projectA, "Bob Task", TaskStatus.TO_DO, TaskPriority.MEDIUM, bob, null);
        Task anotherBobTask = createTask(projectA, "Bob Second Task", TaskStatus.TO_DO, TaskPriority.LOW, bob, null);
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(delete("/api/tasks/" + aliceTask.getId())
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(delete("/api/tasks/" + bobTask.getId())
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isNoContent());

        mockMvc.perform(delete("/api/tasks/" + anotherBobTask.getId())
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isNoContent());

        assertThat(tasksById).containsOnlyKeys(aliceTask.getId());
    }

    @Test
    void crossProjectTaskAccessAndValidationAndCsrfAreEnforced() throws Exception {
        Task betaTask = createTask(projectB, "Beta Secret", TaskStatus.TO_DO, TaskPriority.HIGH, charlie, null);
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(get("/api/tasks/" + betaTask.getId()).cookie(jwtCookieFor(alice)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(patch("/api/tasks/" + betaTask.getId() + "/status")
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "status": "COMPLETED" }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(get("/api/tasks/" + UUID.randomUUID()).cookie(jwtCookieFor(alice)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));

        mockMvc.perform(post("/api/projects/" + projectA.getId() + "/tasks")
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "title": " A " }
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors.title").isNotEmpty());

        mockMvc.perform(post("/api/projects/" + projectA.getId() + "/tasks")
                        .cookie(jwtCookieFor(alice))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "title": "Missing CSRF" }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));

        mockMvc.perform(get("/api/tasks/" + betaTask.getId()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));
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

    private Task createTask(
            Project project,
            String title,
            TaskStatus status,
            TaskPriority priority,
            User creator,
            User assignee
    ) throws Exception {
        Task task = new Task(project, title, null, status, priority, null, creator, assignee);
        return saveTask(task);
    }

    private Task saveTask(Task task) throws Exception {
        if (task.getId() == null) {
            setField(task, "id", UUID.randomUUID());
            invokeMethod(task, "onCreate");
        } else {
            invokeMethod(task, "onUpdate");
        }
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
