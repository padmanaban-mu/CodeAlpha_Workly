import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { LoadingState } from '@/components/LoadingState';
import { StatusBadge } from '@/components/domain';
import {
  Button,
  EmptyState,
  ErrorState,
  FolderIcon,
  PlusIcon,
  Select,
  useToast,
} from '@/components/ui';
import { ProjectErrorState } from '@/features/projects/components/ProjectErrorState';
import { ProjectWorkspaceHeader } from '@/features/projects/components/ProjectWorkspaceHeader';
import { useProjectDetail, useProjectMembers } from '@/features/projects/useProjectData';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { cn } from '@/lib/cn';
import { RoutePaths } from '@/routes/RouteBoundaries';
import { ApiClientError, commentService, taskService } from '@/services';
import type { TaskPriority, TaskStatus } from '@/types/api';
import type { CreateTaskRequest, PatchTaskRequest, UpdateTaskRequest } from '@/types/task';
import { CreateTaskDialog } from './components/CreateTaskDialog';
import { TaskCard } from './components/TaskCard';
import { TaskDetailsDrawer } from './components/TaskDetailsDrawer';
import { useProjectTasks, useTaskComments, useTaskDetail } from './useTaskData';

const DEFAULT_PAGE_SIZE = 50;
const DEFAULT_SORT = 'createdAt,desc';

const BOARD_COLUMNS: ReadonlyArray<{ status: TaskStatus; label: string }> = [
  { status: 'TO_DO', label: 'To Do' },
  { status: 'IN_PROGRESS', label: 'In Progress' },
  { status: 'COMPLETED', label: 'Completed' },
];

const STATUS_FILTER_OPTIONS = [
  { value: '', label: 'All statuses' },
  { value: 'TO_DO', label: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
] as const;

const PRIORITY_FILTER_OPTIONS = [
  { value: '', label: 'All priorities' },
  { value: 'HIGH', label: 'High priority' },
  { value: 'MEDIUM', label: 'Medium priority' },
  { value: 'LOW', label: 'Low priority' },
] as const;

const SORT_OPTIONS = [
  { value: 'createdAt,desc', label: 'Newest first' },
  { value: 'updatedAt,desc', label: 'Recently updated' },
  { value: 'dueDate,asc', label: 'Due date (earliest)' },
  { value: 'priority,desc', label: 'Priority (high–low)' },
  { value: 'title,asc', label: 'Title (A–Z)' },
] as const;

const ALLOWED_SORTS = new Set<string>(SORT_OPTIONS.map((item) => item.value));

function parseStatusParam(raw: string | null): TaskStatus | undefined {
  if (raw === 'TO_DO' || raw === 'IN_PROGRESS' || raw === 'COMPLETED') {
    return raw;
  }
  return undefined;
}

function parsePriorityParam(raw: string | null): TaskPriority | undefined {
  if (raw === 'LOW' || raw === 'MEDIUM' || raw === 'HIGH') {
    return raw;
  }
  return undefined;
}

function parseSortParam(raw: string | null): string {
  return raw && ALLOWED_SORTS.has(raw) ? raw : DEFAULT_SORT;
}

function parsePageParam(raw: string | null): number {
  if (!raw) {
    return 0;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function parseSizeParam(raw: string | null): number {
  if (!raw) {
    return DEFAULT_PAGE_SIZE;
  }
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed >= 1 && parsed <= 100 ? parsed : DEFAULT_PAGE_SIZE;
}

export function ProjectBoardPage() {
  const { projectId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [mobileColumn, setMobileColumn] = useState<TaskStatus>('TO_DO');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createInitialStatus, setCreateInitialStatus] = useState<TaskStatus>('TO_DO');
  const [updatingStatusTaskIds, setUpdatingStatusTaskIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const statusFilter = parseStatusParam(searchParams.get('status'));
  const priorityFilter = parsePriorityParam(searchParams.get('priority'));
  const assigneeFilter = searchParams.get('assigneeId')?.trim() || undefined;
  const sortParam = parseSortParam(searchParams.get('sort'));
  const page = parsePageParam(searchParams.get('page'));
  const size = parseSizeParam(searchParams.get('size'));
  const commentSize = parseSizeParam(searchParams.get('commentSize'));
  const selectedTaskId = searchParams.get('task');

  const {
    project,
    isLoading: isLoadingProject,
    error: projectError,
    reload: reloadProject,
  } = useProjectDetail(projectId);

  const {
    members,
    reload: reloadMembers,
  } = useProjectMembers(projectId, Boolean(project));

  const {
    data: taskPage,
    setData: setTaskPage,
    isLoading: isLoadingTasks,
    error: tasksError,
    reload: reloadTasks,
  } = useProjectTasks(
    projectId,
    {
      status: statusFilter,
      priority: priorityFilter,
      assigneeId: assigneeFilter,
      page,
      size,
      sort: sortParam,
    },
    Boolean(project),
  );

  const {
    task: selectedTask,
    setTask: setSelectedTask,
    isLoading: isLoadingSelectedTask,
    error: selectedTaskError,
  } = useTaskDetail(selectedTaskId, project?.id, Boolean(project));

  const {
    comments,
    totalCount: commentTotalCount,
    hasMore: hasMoreComments,
    isLoading: isLoadingComments,
    isLoadingMore: isLoadingMoreComments,
    error: commentsError,
    loadMore: loadMoreComments,
    appendCreatedComment,
    removeDeletedComment,
    reload: reloadComments,
  } = useTaskComments(
    selectedTask?.id ?? null,
    Boolean(project && selectedTask && !selectedTaskError),
    commentSize,
  );

  useDocumentTitle(project ? `${project.name} — Board` : 'Project Board');

  useEffect(() => {
    setMobileColumn('TO_DO');
  }, [projectId]);

  const updateFilterParams = (updates: Record<string, string | undefined>) => {
    const nextParams = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (!value) {
        nextParams.delete(key);
      } else {
        nextParams.set(key, value);
      }
    }
    nextParams.delete('page');
    setSearchParams(nextParams, { replace: true });
  };

  const goToPage = (nextPage: number) => {
    const nextParams = new URLSearchParams(searchParams);
    if (nextPage <= 0) {
      nextParams.delete('page');
    } else {
      nextParams.set('page', String(nextPage));
    }
    setSearchParams(nextParams);
  };

  const clearAllFilters = () => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('status');
    nextParams.delete('priority');
    nextParams.delete('assigneeId');
    nextParams.delete('page');
    setSearchParams(nextParams, { replace: true });
  };

  const openTaskDrawer = (taskId: string) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('task', taskId);
    setSearchParams(nextParams, { replace: false });
  };

  const closeTaskDrawer = () => {
    if (!searchParams.has('task')) {
      return;
    }
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete('task');
    setSearchParams(nextParams, { replace: true });
  };

  const handleOpenCreateModal = (initialStatus: TaskStatus = 'TO_DO') => {
    setCreateInitialStatus(initialStatus);
    setIsCreateOpen(true);
  };

  const refreshBoardAndProject = () => {
    reloadTasks();
    reloadProject();
  };

  const handleCreateTask = async (payload: CreateTaskRequest) => {
    if (!project) {
      return;
    }
    const created = await taskService.createTask(project.id, payload);
    showToast({
      variant: 'success',
      title: 'Task created',
      message: `"${created.title}" added to ${project.name}.`,
    });
    if (page !== 0) {
      goToPage(0);
    } else {
      reloadTasks();
    }
    reloadProject();
  };

  const performStatusChange = async (
    taskId: string,
    nextStatus: TaskStatus,
    throwOnError: boolean,
  ) => {
    if (updatingStatusTaskIds.has(taskId)) {
      return;
    }
    setUpdatingStatusTaskIds((prev) => {
      const next = new Set(prev);
      next.add(taskId);
      return next;
    });

    try {
      const updated = await taskService.updateTaskStatus(taskId, { status: nextStatus });
      if (selectedTask?.id === taskId) {
        setSelectedTask(updated);
      }
      refreshBoardAndProject();
      const label = BOARD_COLUMNS.find((col) => col.status === nextStatus)?.label ?? nextStatus;
      showToast({
        variant: 'success',
        message: `Task moved to ${label}.`,
      });
    } catch (error) {
      if (throwOnError) {
        throw error;
      }
      const message =
        error instanceof ApiClientError
          ? error.message
          : 'Unable to update task status right now.';
      showToast({
        variant: 'error',
        title: 'Status update failed',
        message,
      });
    } finally {
      setUpdatingStatusTaskIds((prev) => {
        const next = new Set(prev);
        next.delete(taskId);
        return next;
      });
    }
  };

  const handleCardStatusChange = (taskId: string, nextStatus: TaskStatus) => {
    void performStatusChange(taskId, nextStatus, false);
  };

  const handleDrawerStatusChange = async (taskId: string, nextStatus: TaskStatus) => {
    await performStatusChange(taskId, nextStatus, true);
  };

  const handlePatchTask = async (taskId: string, patch: PatchTaskRequest) => {
    const updated = await taskService.patchTask(taskId, patch);
    setSelectedTask(updated);
    refreshBoardAndProject();
    showToast({
      variant: 'success',
      message: 'Task updated.',
    });
  };

  const handleUpdateTaskPut = async (taskId: string, payload: UpdateTaskRequest) => {
    const updated = await taskService.updateTask(taskId, payload);
    setSelectedTask(updated);
    refreshBoardAndProject();
    showToast({
      variant: 'success',
      message: 'Task details saved.',
    });
  };

  const handleDeleteTask = async (taskId: string) => {
    await taskService.deleteTask(taskId);
    closeTaskDrawer();
    setSelectedTask(null);
    refreshBoardAndProject();
    showToast({
      variant: 'success',
      title: 'Task deleted',
      message: 'The task has been permanently removed.',
    });
  };

  const adjustTaskCommentCount = (taskId: string, delta: number) => {
    setSelectedTask((prev) =>
      prev && prev.id === taskId
        ? { ...prev, commentCount: Math.max(0, prev.commentCount + delta) }
        : prev,
    );
    setTaskPage((prev) => {
      if (!prev) {
        return prev;
      }
      return {
        ...prev,
        items: prev.items.map((item) =>
          item.id === taskId
            ? { ...item, commentCount: Math.max(0, item.commentCount + delta) }
            : item,
        ),
      };
    });
  };

  const handleAddComment = async (taskId: string, content: string) => {
    const created = await commentService.createComment(taskId, { content });
    appendCreatedComment(created);
    adjustTaskCommentCount(taskId, 1);
    showToast({
      variant: 'success',
      message: 'Comment added.',
    });
  };

  const handleDeleteComment = async (taskId: string, commentId: string) => {
    await commentService.deleteComment(commentId);
    removeDeletedComment(commentId);
    adjustTaskCommentCount(taskId, -1);
    showToast({
      variant: 'success',
      message: 'Comment deleted.',
    });
  };

  if (isLoadingProject) {
    return (
      <div className="space-y-6">
        <LoadingState variant="skeleton" skeletonRows={2} label="Loading project board..." />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {BOARD_COLUMNS.map((col) => (
            <LoadingState
              key={col.status}
              variant="skeleton"
              skeletonRows={3}
              label={`Loading ${col.label} tasks...`}
            />
          ))}
        </div>
      </div>
    );
  }

  if (projectError) {
    return (
      <ProjectErrorState
        error={projectError}
        onRetry={() => {
          reloadProject();
          reloadMembers();
        }}
      />
    );
  }

  if (!project) {
    return (
      <ErrorState
        statusCode={404}
        title="Project not found"
        message="This project does not exist or you no longer have access to its task board."
        secondaryAction={
          <Link
            to={RoutePaths.projects}
            className="inline-flex min-h-[36px] items-center rounded-[8px] bg-brand-emerald px-3.5 text-xs font-medium text-surface hover:bg-brand-emerald-hover"
          >
            Back to Projects
          </Link>
        }
      />
    );
  }

  const tasks = taskPage?.items ?? [];
  const totalElements = taskPage?.totalElements ?? 0;
  const totalPages = taskPage?.totalPages ?? 0;
  const currentPage = taskPage?.page ?? page;
  const hasNext = taskPage?.hasNext ?? false;
  const hasActiveFilters = Boolean(statusFilter || priorityFilter || assigneeFilter);

  const assigneeFilterOptions = [
    { value: '', label: 'All assignees' },
    ...members.map((member) => ({
      value: member.userId,
      label: member.fullName,
    })),
  ];

  const isDrawerOpen = Boolean(
    selectedTaskId && !selectedTaskError && (selectedTask || isLoadingSelectedTask),
  );

  return (
    <div className="space-y-6">
      <ProjectWorkspaceHeader
        project={project}
        actions={
          <Button leftIcon={<PlusIcon />} onClick={() => handleOpenCreateModal('TO_DO')}>
            New Task
          </Button>
        }
      />

      {/* Board Filters & Sort Controls */}
      <section
        aria-label="Task filters and sorting"
        className="flex flex-col gap-3 rounded-[12px] border border-border-soft bg-surface p-3.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between"
      >
        <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-center">
          <div className="min-w-[148px]">
            <Select
              compact
              aria-label="Filter by status"
              value={statusFilter ?? ''}
              options={STATUS_FILTER_OPTIONS}
              onChange={(event) =>
                updateFilterParams({ status: event.target.value || undefined })
              }
            />
          </div>
          <div className="min-w-[152px]">
            <Select
              compact
              aria-label="Filter by priority"
              value={priorityFilter ?? ''}
              options={PRIORITY_FILTER_OPTIONS}
              onChange={(event) =>
                updateFilterParams({ priority: event.target.value || undefined })
              }
            />
          </div>
          <div className="min-w-[168px]">
            <Select
              compact
              aria-label="Filter by assignee"
              value={assigneeFilter ?? ''}
              options={assigneeFilterOptions}
              onChange={(event) =>
                updateFilterParams({ assigneeId: event.target.value || undefined })
              }
            />
          </div>
          {hasActiveFilters ? (
            <Button variant="ghost" size="sm" onClick={clearAllFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>

        <div className="flex items-center gap-2 sm:min-w-[184px]">
          <Select
            compact
            aria-label="Sort tasks"
            value={sortParam}
            options={SORT_OPTIONS}
            onChange={(event) => updateFilterParams({ sort: event.target.value })}
          />
        </div>
      </section>

      {selectedTaskId && selectedTaskError ? (
        <ErrorState
          statusCode={selectedTaskError.status === 403 ? 403 : 404}
          title={
            selectedTaskError.status === 403
              ? 'You do not have permission to view this task'
              : 'Task not found on this board'
          }
          message={
            selectedTaskError.message ||
            `Task "${selectedTaskId}" could not be loaded for ${project.name}.`
          }
          onRetry={closeTaskDrawer}
          retryLabel="Dismiss"
        />
      ) : null}

      {isLoadingTasks && !taskPage ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {BOARD_COLUMNS.map((col) => (
            <LoadingState
              key={col.status}
              variant="skeleton"
              skeletonRows={3}
              label={`Loading ${col.label} tasks...`}
            />
          ))}
        </div>
      ) : tasksError ? (
        <ErrorState
          statusCode={tasksError.status || 503}
          title="Unable to load project board"
          message={tasksError.message || 'Project tasks could not be loaded right now.'}
          onRetry={reloadTasks}
          secondaryAction={
            <Link
              to={RoutePaths.projects}
              className="inline-flex min-h-[36px] items-center rounded-[8px] border border-border-soft bg-surface px-3 text-xs font-medium text-dark-text hover:bg-canvas"
            >
              Back to Projects
            </Link>
          }
        />
      ) : tasks.length === 0 ? (
        hasActiveFilters ? (
          <EmptyState
            icon={<FolderIcon className="h-5 w-5" />}
            title="No tasks match these filters"
            description="Try adjusting the selected status, priority, or assignee filters to view tasks."
            action={
              <Button variant="secondary" onClick={clearAllFilters}>
                Clear Filters
              </Button>
            }
          />
        ) : totalElements > 0 && currentPage > 0 ? (
          <EmptyState
            icon={<FolderIcon className="h-5 w-5" />}
            title="No tasks on this page"
            description="You navigated beyond the last page of tasks."
            action={
              <Button variant="secondary" onClick={() => goToPage(0)}>
                Return to First Page
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={<FolderIcon className="h-5 w-5" />}
            title="No tasks on this board yet"
            description="Create your first project task to organize deliverables across To Do, In Progress, and Completed."
            action={
              <Button leftIcon={<PlusIcon />} onClick={() => handleOpenCreateModal('TO_DO')}>
                Create First Task
              </Button>
            }
          />
        )
      ) : (
        <div className="space-y-4">
          {/* Mobile column selector (< 768px) */}
          <div
            role="tablist"
            aria-label="Task status columns"
            className="grid grid-cols-3 gap-1.5 rounded-[10px] border border-border-soft bg-surface p-1 md:hidden"
          >
            {BOARD_COLUMNS.map((col) => {
              const count = tasks.filter((task) => task.status === col.status).length;
              const isSelected = mobileColumn === col.status;
              return (
                <button
                  key={col.status}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setMobileColumn(col.status)}
                  className={cn(
                    'min-h-[38px] rounded-[7px] px-2 text-xs font-medium transition-colors',
                    isSelected
                      ? 'bg-brand-emerald font-semibold text-surface'
                      : 'text-slate-text hover:bg-canvas hover:text-dark-text',
                  )}
                >
                  {col.label} ({count})
                </button>
              );
            })}
          </div>

          {/* Board Columns */}
          <div className="md:overflow-x-auto md:pb-2 lg:overflow-visible lg:pb-0">
            <div className="grid grid-cols-1 gap-5 md:min-w-[880px] md:grid-cols-3 lg:min-w-0">
              {BOARD_COLUMNS.map((col) => {
                const columnTasks = tasks.filter((task) => task.status === col.status);
                const isVisibleOnMobile = mobileColumn === col.status;

                return (
                  <section
                    key={col.status}
                    aria-label={`${col.label} tasks`}
                    className={cn(
                      'min-w-0 flex-col gap-3 rounded-[12px] border border-border-soft bg-[#EEF3EF]/75 p-4',
                      isVisibleOnMobile ? 'flex' : 'hidden md:flex',
                    )}
                  >
                    <header className="flex items-center justify-between gap-2 pb-1">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={col.status} size="md" />
                        <span className="text-xs font-semibold text-slate-text tabular-nums">
                          {columnTasks.length}
                        </span>
                      </div>
                      {col.status === 'TO_DO' ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenCreateModal('TO_DO')}
                        >
                          + Add
                        </Button>
                      ) : null}
                    </header>

                    {columnTasks.length === 0 ? (
                      <div className="flex min-h-[120px] items-center justify-center rounded-[10px] border border-dashed border-border-soft bg-surface/65 px-4 text-center text-xs text-slate-text">
                        No tasks in {col.label}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {columnTasks.map((task) => (
                          <TaskCard
                            key={task.id}
                            task={task}
                            onSelectTask={openTaskDrawer}
                            onStatusChange={handleCardStatusChange}
                            isUpdatingStatus={updatingStatusTaskIds.has(task.id)}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          </div>

          {totalPages > 1 ? (
            <nav
              aria-label="Board tasks pagination"
              className="flex flex-col gap-3 border-t border-border-soft pt-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className="text-xs text-slate-text tabular-nums">
                Page <span className="font-semibold text-dark-text">{currentPage + 1}</span> of{' '}
                <span className="font-semibold text-dark-text">{totalPages}</span> ({totalElements}{' '}
                {totalElements === 1 ? 'task' : 'tasks'})
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={currentPage <= 0}
                  onClick={() => goToPage(currentPage - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!hasNext}
                  onClick={() => goToPage(currentPage + 1)}
                >
                  Next
                </Button>
              </div>
            </nav>
          ) : null}
        </div>
      )}

      <CreateTaskDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        projectName={project.name}
        members={members}
        initialStatus={createInitialStatus}
        onCreateTask={handleCreateTask}
      />

      <TaskDetailsDrawer
        isOpen={isDrawerOpen}
        isLoading={isLoadingSelectedTask}
        task={selectedTask}
        comments={comments}
        commentTotalCount={commentTotalCount}
        hasMoreComments={hasMoreComments}
        isLoadingComments={isLoadingComments}
        isLoadingMoreComments={isLoadingMoreComments}
        commentsError={commentsError}
        onRetryLoadComments={reloadComments}
        onLoadMoreComments={() => {
          void loadMoreComments();
        }}
        members={members}
        onClose={closeTaskDrawer}
        onStatusChange={handleDrawerStatusChange}
        onPatchTask={handlePatchTask}
        onUpdateTaskPut={handleUpdateTaskPut}
        onDeleteTask={handleDeleteTask}
        onAddComment={handleAddComment}
        onDeleteComment={handleDeleteComment}
      />
    </div>
  );
}
