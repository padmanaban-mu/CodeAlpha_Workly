package com.workly.backend;

import static org.assertj.core.api.Assertions.assertThat;

import com.workly.backend.comment.Comment;
import com.workly.backend.comment.CommentRepository;
import com.workly.backend.project.Project;
import com.workly.backend.project.ProjectMember;
import com.workly.backend.project.ProjectMemberRepository;
import com.workly.backend.project.ProjectRepository;
import com.workly.backend.project.ProjectRole;
import com.workly.backend.task.Task;
import com.workly.backend.task.TaskPriority;
import com.workly.backend.task.TaskRepository;
import com.workly.backend.task.TaskStatus;
import com.workly.backend.user.User;
import com.workly.backend.user.UserRepository;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ManyToOne;
import java.lang.reflect.Field;
import java.lang.reflect.ParameterizedType;
import java.lang.reflect.Type;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.Map;
import java.util.UUID;
import org.hibernate.boot.Metadata;
import org.hibernate.boot.MetadataSources;
import org.hibernate.boot.registry.StandardServiceRegistry;
import org.hibernate.boot.registry.StandardServiceRegistryBuilder;
import org.hibernate.mapping.Column;
import org.hibernate.mapping.PersistentClass;
import org.hibernate.mapping.Property;
import org.hibernate.mapping.Table;
import org.hibernate.mapping.UniqueKey;
import org.hibernate.type.BasicType;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.repository.JpaRepository;

class JpaEntityMappingTest {

    private static StandardServiceRegistry registry;
    private static Metadata metadata;

    @BeforeAll
    static void buildHibernateMetadataWithoutDatabase() {
        registry = new StandardServiceRegistryBuilder()
                .applySetting("hibernate.dialect", "org.hibernate.dialect.PostgreSQLDialect")
                .applySetting("hibernate.boot.allow_jdbc_metadata_access", "false")
                .applySetting("hibernate.temp.use_jdbc_metadata_defaults", "false")
                .build();

        metadata = new MetadataSources(registry)
                .addAnnotatedClass(User.class)
                .addAnnotatedClass(Project.class)
                .addAnnotatedClass(ProjectMember.class)
                .addAnnotatedClass(Task.class)
                .addAnnotatedClass(Comment.class)
                .buildMetadata();
    }

    @AfterAll
    static void destroyRegistry() {
        if (registry != null) {
            StandardServiceRegistryBuilder.destroy(registry);
        }
    }

    @Test
    void allFiveApprovedEntitiesAreMappedWithUuidPrimaryKeys() {
        assertThat(metadata.getEntityBindings()).hasSize(5);

        assertEntityTableAndUuidPk(User.class, "users");
        assertEntityTableAndUuidPk(Project.class, "projects");
        assertEntityTableAndUuidPk(ProjectMember.class, "project_members");
        assertEntityTableAndUuidPk(Task.class, "tasks");
        assertEntityTableAndUuidPk(Comment.class, "comments");
    }

    @Test
    void userColumnsMatchPostgreSqlSchema() {
        PersistentClass pc = metadata.getEntityBinding(User.class.getName());
        assertColumn(pc, "fullName", "full_name", false, 100);
        assertColumn(pc, "email", "email", false, 255);
        assertColumn(pc, "passwordHash", "password_hash", false, 255);
        assertColumn(pc, "jobTitle", "job_title", true, 80);
        assertColumn(pc, "createdAt", "created_at", false, null);
        assertColumn(pc, "updatedAt", "updated_at", false, null);
        assertThat(pc.getProperty("createdAt").getType().getReturnedClass()).isEqualTo(Instant.class);
        assertThat(pc.getProperty("updatedAt").getType().getReturnedClass()).isEqualTo(Instant.class);
    }

    @Test
    void projectColumnsAndOwnerForeignKeyMatchSchema() throws NoSuchFieldException {
        PersistentClass pc = metadata.getEntityBinding(Project.class.getName());
        assertColumn(pc, "name", "name", false, 100);
        assertColumn(pc, "description", "description", true, 1000);
        assertColumn(pc, "owner", "owner_id", false, null);
        assertColumn(pc, "createdAt", "created_at", false, null);
        assertColumn(pc, "updatedAt", "updated_at", false, null);
        assertLazyManyToOneWithoutCascade(Project.class, "owner");
    }

    @Test
    void projectMemberColumnsRoleEnumAndUniqueConstraintMatchSchema() throws NoSuchFieldException {
        PersistentClass pc = metadata.getEntityBinding(ProjectMember.class.getName());
        assertColumn(pc, "project", "project_id", false, null);
        assertColumn(pc, "user", "user_id", false, null);
        assertColumn(pc, "role", "role", false, 20);
        assertColumn(pc, "joinedAt", "joined_at", false, null);

        assertLazyManyToOneWithoutCascade(ProjectMember.class, "project");
        assertLazyManyToOneWithoutCascade(ProjectMember.class, "user");
        assertStringEnumMapping(ProjectMember.class, "role", pc);

        Table table = pc.getTable();
        assertThat(table.getUniqueKeys().values())
                .extracting(UniqueKey::getName)
                .contains("uq_project_members_project_user");
        UniqueKey uniqueKey = table.getUniqueKey("uq_project_members_project_user");
        assertThat(uniqueKey.getColumns())
                .extracting(Column::getName)
                .containsExactly("project_id", "user_id");
    }

    @Test
    void taskColumnsEnumsAndRelationsMatchSchema() throws NoSuchFieldException {
        PersistentClass pc = metadata.getEntityBinding(Task.class.getName());
        assertColumn(pc, "project", "project_id", false, null);
        assertColumn(pc, "title", "title", false, 160);
        assertColumn(pc, "description", "description", true, 4000);
        assertColumn(pc, "status", "status", false, 20);
        assertColumn(pc, "priority", "priority", false, 20);
        assertColumn(pc, "dueDate", "due_date", true, null);
        assertColumn(pc, "createdBy", "created_by", false, null);
        assertColumn(pc, "assignee", "assignee_id", true, null);
        assertColumn(pc, "createdAt", "created_at", false, null);
        assertColumn(pc, "updatedAt", "updated_at", false, null);

        assertThat(pc.getProperty("dueDate").getType().getReturnedClass()).isEqualTo(LocalDate.class);
        assertLazyManyToOneWithoutCascade(Task.class, "project");
        assertLazyManyToOneWithoutCascade(Task.class, "createdBy");
        assertLazyManyToOneWithoutCascade(Task.class, "assignee");
        assertStringEnumMapping(Task.class, "status", pc);
        assertStringEnumMapping(Task.class, "priority", pc);
    }

    @Test
    void commentColumnsMatchSchemaWithoutUpdatedAt() throws NoSuchFieldException {
        PersistentClass pc = metadata.getEntityBinding(Comment.class.getName());
        assertColumn(pc, "task", "task_id", false, null);
        assertColumn(pc, "author", "author_id", false, null);
        assertColumn(pc, "content", "content", false, 2000);
        assertColumn(pc, "createdAt", "created_at", false, null);
        assertThat(pc.hasProperty("updatedAt")).isFalse();

        assertLazyManyToOneWithoutCascade(Comment.class, "task");
        assertLazyManyToOneWithoutCascade(Comment.class, "author");
    }

    @Test
    void enumsExposeExactApprovedUppercaseValues() {
        assertThat(Arrays.stream(ProjectRole.values()).map(Enum::name))
                .containsExactly("OWNER", "MEMBER");
        assertThat(Arrays.stream(TaskStatus.values()).map(Enum::name))
                .containsExactly("TO_DO", "IN_PROGRESS", "COMPLETED");
        assertThat(Arrays.stream(TaskPriority.values()).map(Enum::name))
                .containsExactly("LOW", "MEDIUM", "HIGH");
    }

    @Test
    void repositoriesProvideCrudWithUuidKeysAndExpectedDomainQueries() {
        Map<Class<?>, Class<?>> expectedRepositories = Map.of(
                UserRepository.class, User.class,
                ProjectRepository.class, Project.class,
                ProjectMemberRepository.class, ProjectMember.class,
                TaskRepository.class, Task.class,
                CommentRepository.class, Comment.class
        );

        expectedRepositories.forEach((repoClass, entityClass) -> {
            assertThat(repoClass.isInterface()).isTrue();
            assertThat(JpaRepository.class).isAssignableFrom(repoClass);
            assertThat(repoClass.getDeclaredMethods()).isNotEmpty();

            Type[] genericInterfaces = repoClass.getGenericInterfaces();
            ParameterizedType jpaRepoType = Arrays.stream(genericInterfaces)
                    .filter(ParameterizedType.class::isInstance)
                    .map(ParameterizedType.class::cast)
                    .filter(pt -> pt.getRawType().equals(JpaRepository.class))
                    .findFirst()
                    .orElseThrow();
            assertThat(jpaRepoType.getActualTypeArguments()).containsExactly(entityClass, UUID.class);
        });
    }

    private static void assertEntityTableAndUuidPk(Class<?> entityClass, String expectedTable) {
        PersistentClass pc = metadata.getEntityBinding(entityClass.getName());
        assertThat(pc).isNotNull();
        assertThat(pc.getTable().getName()).isEqualTo(expectedTable);
        assertThat(pc.getIdentifierProperty().getName()).isEqualTo("id");
        assertThat(pc.getIdentifier().getType().getReturnedClass()).isEqualTo(UUID.class);
    }

    private static void assertColumn(
            PersistentClass pc,
            String propertyName,
            String expectedColumnName,
            boolean expectedNullable,
            Integer expectedLength
    ) {
        Property property = pc.getProperty(propertyName);
        assertThat(property.getColumns()).hasSize(1);
        Column column = (Column) property.getColumns().get(0);
        assertThat(column.getName()).isEqualTo(expectedColumnName);
        assertThat(column.isNullable()).isEqualTo(expectedNullable);
        if (expectedLength != null) {
            assertThat(column.getLength()).isEqualTo(expectedLength.longValue());
        }
    }

    private static void assertLazyManyToOneWithoutCascade(Class<?> entityClass, String fieldName)
            throws NoSuchFieldException {
        Field field = entityClass.getDeclaredField(fieldName);
        ManyToOne annotation = field.getAnnotation(ManyToOne.class);
        assertThat(annotation).isNotNull();
        assertThat(annotation.fetch()).isEqualTo(FetchType.LAZY);
        assertThat(annotation.cascade()).isEmpty();
    }

    private static void assertStringEnumMapping(
            Class<?> entityClass,
            String fieldName,
            PersistentClass pc
    ) throws NoSuchFieldException {
        Field field = entityClass.getDeclaredField(fieldName);
        Enumerated enumerated = field.getAnnotation(Enumerated.class);
        assertThat(enumerated).isNotNull();
        assertThat(enumerated.value()).isEqualTo(EnumType.STRING);

        Property property = pc.getProperty(fieldName);
        BasicType<?> basicType = (BasicType<?>) property.getType();
        assertThat(basicType.getJdbcType().isString()).isTrue();
    }
}
