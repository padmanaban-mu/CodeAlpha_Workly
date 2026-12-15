import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircleIcon,
  Button,
  FormField,
  Input,
  Modal,
  Select,
  Textarea,
} from '@/components/ui';
import { ApiClientError } from '@/services';
import type { TaskPriority, TaskStatus } from '@/types/api';
import type { ProjectMember } from '@/types/project';
import type { CreateTaskRequest } from '@/types/task';
import {
  TASK_LIMITS,
  validateTaskDescription,
  validateTaskDueDate,
  validateTaskTitle,
} from '../taskValidation';

export interface CreateTaskDialogProps {
  isOpen: boolean;
  onClose: () => void;
  projectName: string;
  members: readonly ProjectMember[];
  initialStatus?: TaskStatus;
  onCreateTask: (payload: CreateTaskRequest) => Promise<void>;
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

interface FieldErrors {
  title?: string;
  description?: string;
  dueDate?: string;
  assigneeId?: string;
}

/**
 * Task creation dialog aligned with `POST /api/projects/{projectId}/tasks`.
 * Restricts assignee choices strictly to active members of the current project.
 */
export function CreateTaskDialog({
  isOpen,
  onClose,
  projectName,
  members,
  initialStatus = 'TO_DO',
  onCreateTask,
}: CreateTaskDialogProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>(initialStatus);
  const [priority, setPriority] = useState<TaskPriority>('MEDIUM');
  const [assigneeId, setAssigneeId] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [summaryError, setSummaryError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const dueDateRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setDescription('');
      setStatus(initialStatus);
      setPriority('MEDIUM');
      setAssigneeId('');
      setDueDate('');
      setErrors({});
      setSummaryError('');
      setIsSubmitting(false);
    }
  }, [initialStatus, isOpen]);

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedTitle = title.trim();
    if (trimmedTitle !== title) {
      setTitle(trimmedTitle);
    }

    const titleError = validateTaskTitle(trimmedTitle);
    const descriptionError = validateTaskDescription(description);
    const dueDateError = validateTaskDueDate(dueDate);

    if (titleError || descriptionError || dueDateError) {
      setErrors({
        title: titleError || undefined,
        description: descriptionError || undefined,
        dueDate: dueDateError || undefined,
      });
      setSummaryError('Please correct the highlighted task fields.');
      if (titleError) {
        titleRef.current?.focus();
      } else if (descriptionError) {
        descriptionRef.current?.focus();
      } else {
        dueDateRef.current?.focus();
      }
      return;
    }

    setErrors({});
    setSummaryError('');
    setIsSubmitting(true);

    const payload: CreateTaskRequest = {
      title: trimmedTitle,
      description: description.trim() ? description.trim() : null,
      status,
      priority,
      dueDate: dueDate.trim() ? dueDate.trim() : null,
      assigneeId: assigneeId || null,
    };

    try {
      await onCreateTask(payload);
      onClose();
    } catch (error) {
      if (error instanceof ApiClientError) {
        const assigneeErr =
          error.fieldErrors.assigneeId ??
          (error.code === 'INVALID_OPERATION' &&
          error.message.toLowerCase().includes('assignee')
            ? error.message
            : undefined);

        setErrors({
          title: error.fieldErrors.title,
          description: error.fieldErrors.description,
          dueDate: error.fieldErrors.dueDate,
          assigneeId: assigneeErr,
        });
        setSummaryError(error.message || 'Unable to create task right now.');

        if (error.fieldErrors.title) {
          titleRef.current?.focus();
        } else if (error.fieldErrors.description) {
          descriptionRef.current?.focus();
        } else if (error.fieldErrors.dueDate) {
          dueDateRef.current?.focus();
        }
      } else {
        setSummaryError('Unable to create task right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const assigneeOptions = [
    { value: '', label: 'Unassigned' },
    ...members.map((member) => ({
      value: member.userId,
      label: `${member.fullName} (${member.role})`,
    })),
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create task"
      subtitle={`Add a task to ${projectName}. Assignees are scoped strictly to project members.`}
      size="md"
      closeOnBackdropClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
      hideCloseButton={isSubmitting}
      initialFocusRef={titleRef}
      footer={
        <>
          <Button variant="secondary" disabled={isSubmitting} onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="create-task-form"
            variant="primary"
            isLoading={isSubmitting}
            loadingText="Creating task..."
          >
            Create Task
          </Button>
        </>
      }
    >
      <form
        id="create-task-form"
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        noValidate
        className="space-y-4"
      >
        {summaryError ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[8px] border border-semantic-error-border bg-semantic-error-bg px-3.5 py-3 text-sm text-semantic-error"
          >
            <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{summaryError}</span>
          </div>
        ) : null}

        <FormField
          label="Task title"
          required
          hint={`${TASK_LIMITS.titleMin} to ${TASK_LIMITS.titleMax} characters.`}
          error={errors.title}
        >
          <Input
            ref={titleRef}
            name="title"
            type="text"
            minLength={TASK_LIMITS.titleMin}
            maxLength={TASK_LIMITS.titleMax}
            value={title}
            disabled={isSubmitting}
            placeholder="e.g. Finalize onboarding checklist copy"
            onChange={(event) => {
              const next = event.target.value;
              setTitle(next);
              if (summaryError) {
                setSummaryError('');
              }
              if (errors.title) {
                setErrors((prev) => ({ ...prev, title: validateTaskTitle(next) || undefined }));
              }
            }}
            onBlur={() => {
              const trimmed = title.trim();
              if (trimmed !== title) {
                setTitle(trimmed);
              }
              if (trimmed.length > 0 || errors.title) {
                setErrors((prev) => ({ ...prev, title: validateTaskTitle(trimmed) || undefined }));
              }
            }}
          />
        </FormField>

        <FormField
          label="Description"
          hint={`Optional details (up to ${TASK_LIMITS.descriptionMax} characters).`}
          error={errors.description}
        >
          <Textarea
            ref={descriptionRef}
            name="description"
            rows={3}
            maxLength={TASK_LIMITS.descriptionMax}
            value={description}
            disabled={isSubmitting}
            placeholder="Add context, acceptance criteria, or notes for teammates..."
            onChange={(event) => {
              const next = event.target.value;
              setDescription(next);
              if (errors.description) {
                setErrors((prev) => ({
                  ...prev,
                  description: validateTaskDescription(next) || undefined,
                }));
              }
            }}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Status">
            <Select
              name="status"
              value={status}
              disabled={isSubmitting}
              options={STATUS_OPTIONS}
              onChange={(event) => setStatus(event.target.value as TaskStatus)}
            />
          </FormField>

          <FormField label="Priority">
            <Select
              name="priority"
              value={priority}
              disabled={isSubmitting}
              options={PRIORITY_OPTIONS}
              onChange={(event) => setPriority(event.target.value as TaskPriority)}
            />
          </FormField>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Assignee" error={errors.assigneeId}>
            <Select
              name="assigneeId"
              value={assigneeId}
              disabled={isSubmitting}
              options={assigneeOptions}
              onChange={(event) => {
                setAssigneeId(event.target.value);
                if (errors.assigneeId) {
                  setErrors((prev) => ({ ...prev, assigneeId: undefined }));
                }
              }}
            />
          </FormField>

          <FormField label="Due date" error={errors.dueDate}>
            <Input
              ref={dueDateRef}
              name="dueDate"
              type="date"
              value={dueDate}
              disabled={isSubmitting}
              onChange={(event) => {
                const next = event.target.value;
                setDueDate(next);
                if (errors.dueDate) {
                  setErrors((prev) => ({
                    ...prev,
                    dueDate: validateTaskDueDate(next) || undefined,
                  }));
                }
              }}
            />
          </FormField>
        </div>
      </form>
    </Modal>
  );
}
