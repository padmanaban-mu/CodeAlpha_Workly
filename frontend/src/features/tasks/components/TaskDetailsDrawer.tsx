import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { LoadingState } from '@/components/LoadingState';
import {
  AlertCircleIcon,
  Badge,
  Button,
  CloseIcon,
  ConfirmationDialog,
  Divider,
  FormField,
  IconButton,
  Input,
  Select,
  Textarea,
} from '@/components/ui';
import { ApiClientError } from '@/services';
import type { TaskPriority, TaskStatus } from '@/types/api';
import type { ProjectMember } from '@/types/project';
import type { PatchTaskRequest, TaskComment, TaskDetail, UpdateTaskRequest } from '@/types/task';
import {
  TASK_LIMITS,
  validateTaskDescription,
  validateTaskDueDate,
  validateTaskTitle,
} from '../taskValidation';
import { TaskCommentsSection } from './TaskCommentsSection';

export interface TaskDetailsDrawerProps {
  isOpen: boolean;
  isLoading?: boolean;
  task: TaskDetail | null;
  comments: readonly TaskComment[];
  commentTotalCount: number;
  hasMoreComments?: boolean;
  isLoadingComments?: boolean;
  isLoadingMoreComments?: boolean;
  commentsError?: ApiClientError | null;
  onRetryLoadComments?: () => void;
  onLoadMoreComments?: () => void;
  members: readonly ProjectMember[];
  onClose: () => void;
  onStatusChange: (taskId: string, nextStatus: TaskStatus) => Promise<void>;
  onPatchTask: (taskId: string, patch: PatchTaskRequest) => Promise<void>;
  onUpdateTaskPut: (taskId: string, payload: UpdateTaskRequest) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onAddComment: (taskId: string, content: string) => Promise<void>;
  onDeleteComment: (taskId: string, commentId: string) => Promise<void>;
}

const STATUS_OPTIONS = [
  { value: 'TO_DO', label: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
] as const;

const PRIORITY_OPTIONS = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
] as const;

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

function formatDateTime(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  return Number.isNaN(parsed.getTime()) ? isoTimestamp : DATE_TIME_FORMATTER.format(parsed);
}

/**
 * Right-anchored slide-over Task Details drawer (full screen < 768px) powered by native `<dialog>`.
 * Supports dedicated status PATCH, presence-tracked metadata PATCH, full PUT editing, and permission-checked DELETE.
 */
export function TaskDetailsDrawer({
  isOpen,
  isLoading = false,
  task,
  comments,
  commentTotalCount,
  hasMoreComments = false,
  isLoadingComments = false,
  isLoadingMoreComments = false,
  commentsError = null,
  onRetryLoadComments,
  onLoadMoreComments,
  members,
  onClose,
  onStatusChange,
  onPatchTask,
  onUpdateTaskPut,
  onDeleteTask,
  onAddComment,
  onDeleteComment,
}: TaskDetailsDrawerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const editTitleInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();

  const [isEditingText, setIsEditingText] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editErrors, setEditErrors] = useState<{ title?: string; description?: string }>({});
  const [dueDateError, setDueDateError] = useState('');
  const [mutationError, setMutationError] = useState('');
  const [isMutatingMetadata, setIsMutatingMetadata] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (task) {
      setIsEditingText(false);
      setEditTitle(task.title);
      setEditDescription(task.description ?? '');
      setEditErrors({});
      setDueDateError('');
      setMutationError('');
      setIsMutatingMetadata(false);
      setIsSavingEdit(false);
      setIsDeleteConfirmOpen(false);
      setIsDeleting(false);
    }
  }, [task]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    if (isOpen && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => {
        closeBtnRef.current?.focus();
      });
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    const handleCancel = (event: Event) => {
      event.preventDefault();
      if (isSavingEdit || isDeleting || isDeleteConfirmOpen) {
        return;
      }
      if (isEditingText) {
        setIsEditingText(false);
        if (task) {
          setEditTitle(task.title);
          setEditDescription(task.description ?? '');
        }
        setEditErrors({});
        setMutationError('');
        return;
      }
      onClose();
    };

    const handleBackdropClick = (event: MouseEvent) => {
      if (isSavingEdit || isDeleting || isDeleteConfirmOpen) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest('dialog') !== dialog) {
        return;
      }
      if (panelRef.current && !panelRef.current.contains(target)) {
        onClose();
      }
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('click', handleBackdropClick);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('click', handleBackdropClick);
    };
  }, [isDeleteConfirmOpen, isDeleting, isEditingText, isSavingEdit, onClose, task]);

  const startEditing = () => {
    if (!task) {
      return;
    }
    setEditTitle(task.title);
    setEditDescription(task.description ?? '');
    setEditErrors({});
    setMutationError('');
    setIsEditingText(true);
    requestAnimationFrame(() => {
      editTitleInputRef.current?.focus();
    });
  };

  const handleSavePut = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!task || isSavingEdit) {
      return;
    }

    const trimmedTitle = editTitle.trim();
    const titleError = validateTaskTitle(trimmedTitle);
    const descriptionError = validateTaskDescription(editDescription);

    if (titleError || descriptionError) {
      setEditErrors({
        title: titleError || undefined,
        description: descriptionError || undefined,
      });
      if (titleError) {
        editTitleInputRef.current?.focus();
      }
      return;
    }

    setEditErrors({});
    setMutationError('');
    setIsSavingEdit(true);

    const payload: UpdateTaskRequest = {
      title: trimmedTitle,
      description: editDescription.trim() ? editDescription.trim() : null,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate,
      assigneeId: task.assignee?.id ?? null,
    };

    try {
      await onUpdateTaskPut(task.id, payload);
      setIsEditingText(false);
    } catch (error) {
      if (error instanceof ApiClientError) {
        if (error.fieldErrors.title || error.fieldErrors.description) {
          setEditErrors({
            title: error.fieldErrors.title,
            description: error.fieldErrors.description,
          });
        }
        setMutationError(error.message || 'Unable to update task details.');
      } else {
        setMutationError('Unable to update task details right now.');
      }
    } finally {
      setIsSavingEdit(false);
    }
  };

  const runMetadataMutation = async (fn: () => Promise<void>) => {
    if (isMutatingMetadata) {
      return;
    }
    setMutationError('');
    setIsMutatingMetadata(true);
    try {
      await fn();
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : 'Unable to update task property right now.';
      setMutationError(message);
    } finally {
      setIsMutatingMetadata(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!task || isDeleting) {
      return;
    }
    setIsDeleting(true);
    setMutationError('');
    try {
      await onDeleteTask(task.id);
      setIsDeleteConfirmOpen(false);
    } catch (error) {
      setIsDeleteConfirmOpen(false);
      setMutationError(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to delete this task right now.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const assigneeOptions = [
    { value: '', label: 'Unassigned' },
    ...members.map((member) => ({
      value: member.userId,
      label: `${member.fullName} (${member.role})`,
    })),
  ];

  const canDelete = Boolean(task?.canDelete);
  const metadataDisabled = isMutatingMetadata || isSavingEdit || isDeleting;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="inset-0 m-0 ml-auto h-dvh max-h-none w-screen max-w-none border-0 bg-transparent p-0"
    >
      <div
        ref={panelRef}
        className="ml-auto flex h-dvh w-full flex-col border-l border-border-soft bg-surface text-dark-text shadow-[var(--shadow-modal)] md:w-[520px] lg:w-[600px]"
      >
        {/* Sticky Drawer Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border-soft px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <Badge tone="neutral" shape="chip" size="sm">
              {task?.projectName ?? 'Project Task'}
            </Badge>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {task && !isEditingText ? (
              <Button variant="secondary" size="sm" disabled={metadataDisabled} onClick={startEditing}>
                Edit
              </Button>
            ) : null}

            {task && canDelete ? (
              <Button
                variant="destructive-outline"
                size="sm"
                disabled={metadataDisabled}
                onClick={() => setIsDeleteConfirmOpen(true)}
              >
                Delete Task
              </Button>
            ) : null}

            <IconButton
              ref={closeBtnRef}
              variant="ghost"
              size="sm"
              disabled={isSavingEdit || isDeleting}
              aria-label="Close task details"
              icon={<CloseIcon className="h-4 w-4" />}
              onClick={onClose}
            />
          </div>
        </div>

        {/* Drawer Body */}
        {isLoading && !task ? (
          <div className="p-6">
            <h2 id={titleId} className="visually-hidden">
              Loading task details
            </h2>
            <LoadingState variant="skeleton" skeletonRows={5} label="Loading task details..." />
          </div>
        ) : task ? (
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6">
            {mutationError ? (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-[8px] border border-semantic-error-border bg-semantic-error-bg px-3.5 py-3 text-sm text-semantic-error"
              >
                <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{mutationError}</span>
              </div>
            ) : null}

            {isEditingText ? (
              <form
                onSubmit={(event) => {
                  void handleSavePut(event);
                }}
                noValidate
                className="space-y-4"
              >
                <h2 id={titleId} className="visually-hidden">
                  Edit {task.title}
                </h2>

                <FormField
                  label="Task title"
                  required
                  hint={`${TASK_LIMITS.titleMin} to ${TASK_LIMITS.titleMax} characters (PUT update).`}
                  error={editErrors.title}
                >
                  <Input
                    ref={editTitleInputRef}
                    name="editTitle"
                    value={editTitle}
                    maxLength={TASK_LIMITS.titleMax}
                    disabled={isSavingEdit}
                    onChange={(event) => {
                      const next = event.target.value;
                      setEditTitle(next);
                      if (editErrors.title) {
                        setEditErrors((prev) => ({
                          ...prev,
                          title: validateTaskTitle(next) || undefined,
                        }));
                      }
                    }}
                  />
                </FormField>

                <FormField label="Description" error={editErrors.description}>
                  <Textarea
                    name="editDescription"
                    rows={4}
                    maxLength={TASK_LIMITS.descriptionMax}
                    value={editDescription}
                    disabled={isSavingEdit}
                    placeholder="Add task details..."
                    onChange={(event) => {
                      const next = event.target.value;
                      setEditDescription(next);
                      if (editErrors.description) {
                        setEditErrors((prev) => ({
                          ...prev,
                          description: validateTaskDescription(next) || undefined,
                        }));
                      }
                    }}
                  />
                </FormField>

                <div className="flex flex-wrap justify-end gap-2.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={isSavingEdit}
                    onClick={() => {
                      setIsEditingText(false);
                      setEditTitle(task.title);
                      setEditDescription(task.description ?? '');
                      setEditErrors({});
                      setMutationError('');
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    isLoading={isSavingEdit}
                    loadingText="Saving..."
                  >
                    Save Changes
                  </Button>
                </div>
              </form>
            ) : (
              <div className="space-y-2">
                <h2
                  id={titleId}
                  className="font-heading text-xl font-bold leading-snug text-dark-text"
                >
                  {task.title}
                </h2>
              </div>
            )}

            {/* Metadata Grid (Dedicated status PATCH + presence-tracked field PATCH) */}
            <section
              aria-label="Task properties"
              className="grid gap-4 rounded-[10px] border border-border-soft bg-canvas p-4 sm:grid-cols-2"
            >
              <FormField label="Status">
                <Select
                  compact
                  name="drawerStatus"
                  value={task.status}
                  disabled={metadataDisabled}
                  options={STATUS_OPTIONS}
                  onChange={(event) => {
                    const nextStatus = event.target.value as TaskStatus;
                    void runMetadataMutation(() => onStatusChange(task.id, nextStatus));
                  }}
                />
              </FormField>

              <FormField label="Priority">
                <Select
                  compact
                  name="drawerPriority"
                  value={task.priority}
                  disabled={metadataDisabled}
                  options={PRIORITY_OPTIONS}
                  onChange={(event) => {
                    const nextPriority = event.target.value as TaskPriority;
                    void runMetadataMutation(() =>
                      onPatchTask(task.id, { priority: nextPriority }),
                    );
                  }}
                />
              </FormField>

              <FormField label="Assignee">
                <Select
                  compact
                  name="drawerAssignee"
                  value={task.assignee?.id ?? ''}
                  disabled={metadataDisabled}
                  options={assigneeOptions}
                  onChange={(event) => {
                    const nextAssigneeId = event.target.value || null;
                    void runMetadataMutation(() =>
                      onPatchTask(task.id, { assigneeId: nextAssigneeId }),
                    );
                  }}
                />
              </FormField>

              <FormField label="Due date" error={dueDateError}>
                <div className="flex items-center gap-2">
                  <Input
                    compact
                    name="drawerDueDate"
                    type="date"
                    value={task.dueDate ?? ''}
                    disabled={metadataDisabled}
                    onChange={(event) => {
                      const next = event.target.value;
                      const err = validateTaskDueDate(next);
                      setDueDateError(err);
                      if (!err) {
                        void runMetadataMutation(() =>
                          onPatchTask(task.id, { dueDate: next || null }),
                        );
                      }
                    }}
                  />
                  {task.dueDate ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={metadataDisabled}
                      aria-label="Clear due date"
                      onClick={() => {
                        setDueDateError('');
                        void runMetadataMutation(() =>
                          onPatchTask(task.id, { dueDate: null }),
                        );
                      }}
                    >
                      Clear
                    </Button>
                  ) : null}
                </div>
              </FormField>
            </section>

            {/* Description Display */}
            {!isEditingText ? (
              <section aria-label="Task description" className="space-y-2">
                <h2 className="font-heading text-sm font-semibold text-dark-text">Description</h2>
                {task.description?.trim() ? (
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-dark-text">
                    {task.description}
                  </p>
                ) : (
                  <p className="text-sm italic text-slate-text">
                    No description provided. Click Edit to add details.
                  </p>
                )}
              </section>
            ) : null}

            {/* Creator & Audit Metadata */}
            <dl className="grid gap-3 rounded-[8px] border border-border-soft bg-surface px-4 py-3 text-xs text-slate-text sm:grid-cols-3">
              <div>
                <dt className="font-medium">Created by</dt>
                <dd className="mt-0.5 font-semibold text-dark-text">{task.createdBy.fullName}</dd>
              </div>
              <div>
                <dt className="font-medium">Created</dt>
                <dd className="mt-0.5 text-dark-text tabular-nums">
                  {formatDateTime(task.createdAt)}
                </dd>
              </div>
              <div>
                <dt className="font-medium">Last updated</dt>
                <dd className="mt-0.5 text-dark-text tabular-nums">
                  {formatDateTime(task.updatedAt)}
                </dd>
              </div>
            </dl>

            <Divider />

            {/* Embedded Discussion Section */}
            <TaskCommentsSection
              taskId={task.id}
              comments={comments}
              totalCount={commentTotalCount}
              hasMore={hasMoreComments}
              isLoading={isLoadingComments}
              isLoadingMore={isLoadingMoreComments}
              loadError={commentsError}
              onRetryLoad={onRetryLoadComments}
              onLoadMore={onLoadMoreComments}
              onAddComment={onAddComment}
              onDeleteComment={onDeleteComment}
            />
          </div>
        ) : null}
      </div>

      {task && canDelete ? (
        <ConfirmationDialog
          isOpen={isDeleteConfirmOpen}
          onCancel={() => {
            if (!isDeleting) {
              setIsDeleteConfirmOpen(false);
            }
          }}
          onConfirm={() => {
            void handleConfirmDelete();
          }}
          title="Delete this task?"
          description={
            <>
              Deleting <strong className="font-semibold text-dark-text">{task.title}</strong>{' '}
              permanently removes the task and all associated comments.
            </>
          }
          confirmLabel="Delete Task"
          variant="destructive"
          isLoading={isDeleting}
        />
      ) : null}
    </dialog>
  );
}
