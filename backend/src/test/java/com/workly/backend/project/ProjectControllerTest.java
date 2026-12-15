package com.workly.backend.project;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.workly.backend.config.CorsProperties;
import com.workly.backend.config.JwtProperties;
import com.workly.backend.exception.GlobalExceptionHandler;
import com.workly.backend.security.AuthCookieService;
import com.workly.backend.security.CsrfController;
import com.workly.backend.security.JwtAuthenticationFilter;
import com.workly.backend.security.JwtService;
import com.workly.backend.security.SecurityConfig;
import com.workly.backend.task.Task;
import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskRepository;
import com.workly.backend.task.TaskStatus;
import com.workly.backend.user.User;
import com.workly.backend.user.UserRepository;
import jakarta.servlet.http.Cookie;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.time.Instant;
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

@WebMvcTest(controllers = {ProjectController.class, ProjectMemberController.class, CsrfController.class})
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        JwtService.class,
        AuthCookieService.class,
        ProjectAccessSupport.class,
        ProjectService.class,
        ProjectMemberService.class,
        GlobalExceptionHandler.class
})
@EnableConfigurationProperties({CorsProperties.class, JwtProperties.class})
@ActiveProfiles("test")
class ProjectControllerTest {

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

    private Map<UUID, User> usersById;
    private Map<UUID, Project> projectsById;
    private Map<UUID, ProjectMember> membersById;
    private Map<UUID, Task> tasksById;

    private User alice;
    private User bob;
    private User charlie;

    @BeforeEach
    void setUpInMemoryRepositories() throws Exception {
        usersById = new ConcurrentHashMap<>();
        projectsById = new ConcurrentHashMap<>();
        membersById = new ConcurrentHashMap<>();
        tasksById = new ConcurrentHashMap<>();

        alice = persistUser("Alice Owner", "alice@workly.io", "Tech Lead");
        bob = persistUser("Bob Member", "bob@workly.io", "Backend Dev");
        charlie = persistUser("Charlie Outsider", "charlie@workly.io", null);

        when(userRepository.findById(any(UUID.class)))
                .thenAnswer(inv -> Optional.ofNullable(usersById.get(inv.getArgument(0))));
        when(userRepository.findByEmailIgnoreCase(any(String.class)))
                .thenAnswer(inv -> {
                    String email = inv.getArgument(0);
                    return usersById.values().stream()
                            .filter(u -> u.getEmail().equalsIgnoreCase(email))
                            .findFirst();
                });

        when(projectRepository.save(any(Project.class))).thenAnswer(inv -> saveProject(inv.getArgument(0)));
        when(projectRepository.saveAndFlush(any(Project.class)))
                .thenAnswer(inv -> saveProject(inv.getArgument(0)));
        when(projectRepository.findById(any(UUID.class)))
                .thenAnswer(inv -> Optional.ofNullable(projectsById.get(inv.getArgument(0))));
        doAnswer(inv -> {
            UUID pid = inv.getArgument(0);
            projectsById.remove(pid);
            membersById.values().removeIf(pm -> pm.getProject().getId().equals(pid));
            tasksById.values().removeIf(t -> t.getProject().getId().equals(pid));
            return null;
        }).when(projectRepository).deleteByProjectId(any(UUID.class));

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

        when(projectMemberRepository.save(any(ProjectMember.class)))
                .thenAnswer(inv -> saveMember(inv.getArgument(0)));
        when(projectMemberRepository.findByProjectIdAndUserId(any(UUID.class), any(UUID.class)))
                .thenAnswer(inv -> {
                    UUID pid = inv.getArgument(0);
                    UUID uid = inv.getArgument(1);
                    return membersById.values().stream()
                            .filter(pm -> pm.getProject().getId().equals(pid)
                                    && pm.getUser().getId().equals(uid))
                            .findFirst();
                });
        when(projectMemberRepository.existsByProjectIdAndUserId(any(UUID.class), any(UUID.class)))
                .thenAnswer(inv -> {
                    UUID pid = inv.getArgument(0);
                    UUID uid = inv.getArgument(1);
                    return membersById.values().stream()
                            .anyMatch(pm -> pm.getProject().getId().equals(pid)
                                    && pm.getUser().getId().equals(uid));
                });
        when(projectMemberRepository.countByProjectId(any(UUID.class)))
                .thenAnswer(inv -> {
                    UUID pid = inv.getArgument(0);
                    return membersById.values().stream()
                            .filter(pm -> pm.getProject().getId().equals(pid))
                            .count();
                });
        when(projectMemberRepository.findAllWithUserByProjectId(any(UUID.class)))
                .thenAnswer(inv -> {
                    UUID pid = inv.getArgument(0);
                    return membersById.values().stream()
                            .filter(pm -> pm.getProject().getId().equals(pid))
                            .sorted(Comparator.comparing(ProjectMember::getJoinedAt))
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
        when(projectMemberRepository.findAllByUserIdAndProjectIdIn(any(UUID.class), anyCollection()))
                .thenAnswer(inv -> {
                    UUID uid = inv.getArgument(0);
                    Collection<UUID> ids = inv.getArgument(1);
                    return membersById.values().stream()
                            .filter(pm -> pm.getUser().getId().equals(uid)
                                    && ids.contains(pm.getProject().getId()))
                            .toList();
                });
        doAnswer(inv -> {
            ProjectMember pm = inv.getArgument(0);
            membersById.remove(pm.getId());
            return null;
        }).when(projectMemberRepository).delete(any(ProjectMember.class));

        when(taskRepository.countByProjectIdGroupedByStatus(any(UUID.class)))
                .thenAnswer(inv -> {
                    UUID pid = inv.getArgument(0);
                    return tasksById.values().stream()
                            .filter(t -> t.getProject().getId().equals(pid))
                            .collect(Collectors.groupingBy(Task::getStatus, Collectors.counting()))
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
        when(taskRepository.unassignTasksForMember(any(UUID.class), any(UUID.class), any(Instant.class)))
                .thenAnswer(inv -> {
                    UUID pid = inv.getArgument(0);
                    UUID uid = inv.getArgument(1);
                    int updated = 0;
                    for (Task task : tasksById.values()) {
                        if (task.getProject().getId().equals(pid)
                                && task.getAssignee() != null
                                && task.getAssignee().getId().equals(uid)) {
                            task.setAssignee(null);
                            updated++;
                        }
                    }
                    return updated;
                });
    }

    @Test
    void createMultipleProjectsAutomaticallyCreatesOwnerMembership() throws Exception {
        Cookie aliceJwt = jwtCookieFor(alice);
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(post("/api/projects")
                        .cookie(aliceJwt, xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "  Website Relaunch  ",
                                  "description": "Q1 redesign"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNotEmpty())
                .andExpect(jsonPath("$.name").value("Website Relaunch"))
                .andExpect(jsonPath("$.description").value("Q1 redesign"))
                .andExpect(jsonPath("$.myRole").value("OWNER"))
                .andExpect(jsonPath("$.memberCount").value(1))
                .andExpect(jsonPath("$.totalTaskCount").value(0))
                .andExpect(jsonPath("$.completedTaskCount").value(0));

        mockMvc.perform(post("/api/projects")
                        .cookie(aliceJwt, xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Mobile App MVP"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.myRole").value("OWNER"));

        assertThat(projectsById).hasSize(2);
        assertThat(membersById).hasSize(2);
        assertThat(membersById.values())
                .allMatch(pm -> pm.getUser().getId().equals(alice.getId())
                        && pm.getRole() == ProjectRole.OWNER);
    }

    @Test
    void listProjectsIsScopedStrictlyToAuthenticatedUser() throws Exception {
        Project aliceProject = createProjectEntity("Alice Project", "Owned by Alice", alice);
        createProjectEntity("Bob Project", "Owned by Bob", bob);
        addTask(aliceProject, "Task 1", TaskStatus.COMPLETED, alice, alice);
        addTask(aliceProject, "Task 2", TaskStatus.TO_DO, alice, null);

        mockMvc.perform(get("/api/projects").cookie(jwtCookieFor(alice)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].name").value("Alice Project"))
                .andExpect(jsonPath("$.items[0].myRole").value("OWNER"))
                .andExpect(jsonPath("$.items[0].memberCount").value(1))
                .andExpect(jsonPath("$.items[0].totalTaskCount").value(2))
                .andExpect(jsonPath("$.items[0].completedTaskCount").value(1))
                .andExpect(jsonPath("$.totalElements").value(1))
                .andExpect(jsonPath("$.hasNext").value(false));

        mockMvc.perform(get("/api/projects").cookie(jwtCookieFor(charlie)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isEmpty())
                .andExpect(jsonPath("$.totalElements").value(0));
    }

    @Test
    void unauthorizedAndNonMemberAccessIsRejectedWith401Or403AndMissingWith404() throws Exception {
        Project aliceProject = createProjectEntity("Private Workspace", null, alice);

        mockMvc.perform(get("/api/projects/" + aliceProject.getId()))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("AUTHENTICATION_REQUIRED"));

        mockMvc.perform(get("/api/projects/" + aliceProject.getId())
                        .cookie(jwtCookieFor(charlie)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(get("/api/projects/" + UUID.randomUUID())
                        .cookie(jwtCookieFor(alice)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("RESOURCE_NOT_FOUND"));
    }

    @Test
    void onlyOwnerCanUpdateOrDeleteProject() throws Exception {
        Project aliceProject = createProjectEntity("Core API", "Initial", alice);
        saveMember(new ProjectMember(aliceProject, bob, ProjectRole.MEMBER));
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(put("/api/projects/" + aliceProject.getId())
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Hacked Name", "description": "Nope" }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(delete("/api/projects/" + aliceProject.getId())
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(put("/api/projects/" + aliceProject.getId())
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Core API v2", "description": "Updated description" }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Core API v2"))
                .andExpect(jsonPath("$.description").value("Updated description"))
                .andExpect(jsonPath("$.myRole").value("OWNER"))
                .andExpect(jsonPath("$.owner.email").value("alice@workly.io"));

        mockMvc.perform(delete("/api/projects/" + aliceProject.getId())
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isNoContent());

        assertThat(projectsById).isEmpty();
    }

    @Test
    void addMemberByExactEmailHandlesUnknownEmailDuplicateAndNonOwner() throws Exception {
        Project project = createProjectEntity("Team Space", null, alice);
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(post("/api/projects/" + project.getId() + "/members")
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "email": "unknown@workly.io" }
                                """))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("USER_NOT_FOUND"));

        mockMvc.perform(post("/api/projects/" + project.getId() + "/members")
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "email": "  BOB@WORKLY.IO " }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.userId").value(bob.getId().toString()))
                .andExpect(jsonPath("$.email").value("bob@workly.io"))
                .andExpect(jsonPath("$.role").value("MEMBER"));

        mockMvc.perform(post("/api/projects/" + project.getId() + "/members")
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "email": "bob@workly.io" }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_PROJECT_MEMBER"));

        mockMvc.perform(post("/api/projects/" + project.getId() + "/members")
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "email": "charlie@workly.io" }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(get("/api/projects/" + project.getId() + "/members")
                        .cookie(jwtCookieFor(bob)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void removingMemberUnassignsTheirTasksPreservesTasksAndRevokesAccess() throws Exception {
        Project project = createProjectEntity("Delivery Board", null, alice);
        Project otherProject = createProjectEntity("Other Board", null, bob);
        saveMember(new ProjectMember(project, bob, ProjectRole.MEMBER));

        Task bobTaskInProject = addTask(project, "Bob Task", TaskStatus.IN_PROGRESS, alice, bob);
        Task bobTaskInOtherProject = addTask(otherProject, "Other Task", TaskStatus.TO_DO, bob, bob);
        Cookie xsrf = fetchCsrfCookie();

        mockMvc.perform(delete("/api/projects/" + project.getId() + "/members/" + alice.getId())
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INVALID_OPERATION"));

        mockMvc.perform(delete("/api/projects/" + project.getId() + "/members/" + bob.getId())
                        .cookie(jwtCookieFor(alice), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isNoContent());

        assertThat(tasksById).containsKey(bobTaskInProject.getId());
        assertThat(tasksById.get(bobTaskInProject.getId()).getAssignee()).isNull();
        assertThat(tasksById.get(bobTaskInOtherProject.getId()).getAssignee().getId())
                .isEqualTo(bob.getId());

        mockMvc.perform(get("/api/projects/" + project.getId()).cookie(jwtCookieFor(bob)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));
    }

    @Test
    void memberCannotRemoveSelfOrAnotherMemberAndCsrfIsEnforcedOnMutatingEndpoints() throws Exception {
        Project project = createProjectEntity("Team Alpha", null, alice);
        saveMember(new ProjectMember(project, bob, ProjectRole.MEMBER));
        saveMember(new ProjectMember(project, charlie, ProjectRole.MEMBER));
        Task bobTask = addTask(project, "Bob Task", TaskStatus.TO_DO, bob, bob);

        mockMvc.perform(post("/api/projects")
                        .cookie(jwtCookieFor(alice))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                { "name": "Missing CSRF" }
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("CSRF_INVALID"));

        Cookie xsrf = fetchCsrfCookie();
        mockMvc.perform(delete("/api/projects/" + project.getId() + "/members/" + bob.getId())
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        mockMvc.perform(delete("/api/projects/" + project.getId() + "/members/" + charlie.getId())
                        .cookie(jwtCookieFor(bob), xsrf)
                        .header("X-XSRF-TOKEN", xsrf.getValue()))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ACCESS_DENIED"));

        assertThat(bobTask.getAssignee().getId()).isEqualTo(bob.getId());
        assertThat(membersById.values())
                .anyMatch(pm -> pm.getProject().getId().equals(project.getId())
                        && pm.getUser().getId().equals(bob.getId()));
    }

    private Cookie jwtCookieFor(User user) {
        String token = jwtService.generateToken(user.getId(), user.getEmail());
        return new Cookie("workly_token", token);
    }

    private Cookie fetchCsrfCookie() throws Exception {
        MvcResult result = mockMvc.perform(get("/api/auth/csrf"))
                .andExpect(status().isNoContent())
                .andReturn();
        Cookie xsrf = result.getResponse().getCookie("XSRF-TOKEN");
        assertThat(xsrf).isNotNull();
        return xsrf;
    }

    private User persistUser(String fullName, String email, String jobTitle) throws Exception {
        User user = new User(fullName, email, "hash", jobTitle);
        setField(user, "id", UUID.randomUUID());
        invokeMethod(user, "onCreate");
        usersById.put(user.getId(), user);
        return user;
    }

    private Project createProjectEntity(String name, String description, User owner) throws Exception {
        Project project = saveProject(new Project(name, description, owner));
        saveMember(new ProjectMember(project, owner, ProjectRole.OWNER));
        return project;
    }

    private Project saveProject(Project project) throws Exception {
        if (project.getId() == null) {
            setField(project, "id", UUID.randomUUID());
            invokeMethod(project, "onCreate");
        } else {
            invokeMethod(project, "onUpdate");
        }
        projectsById.put(project.getId(), project);
        return project;
    }

    private ProjectMember saveMember(ProjectMember member) throws Exception {
        if (member.getId() == null) {
            setField(member, "id", UUID.randomUUID());
            invokeMethod(member, "onCreate");
        }
        membersById.put(member.getId(), member);
        return member;
    }

    private Task addTask(
            Project project,
            String title,
            TaskStatus status,
            User creator,
            User assignee
    ) throws Exception {
        Task task = new Task(project, title, null, status, TaskPriority.MEDIUM, null, creator, assignee);
        setField(task, "id", UUID.randomUUID());
        invokeMethod(task, "onCreate");
        tasksById.put(task.getId(), task);
        return task;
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
