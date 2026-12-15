import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircleIcon,
  Button,
  FormField,
  InfoCircleIcon,
  Input,
  Modal,
  Textarea,
  useToast,
} from '@/components/ui';
import { ApiClientError, projectService } from '@/services';
import type { ProjectDetail, ProjectSummary } from '@/types/project';
import {
  PROJECT_LIMITS,
  validateProjectDescription,
  validateProjectName,
} from '../projectValidation';

interface ProjectFormModalBaseProps {
  mode: 'create' | 'edit';
  isOpen: boolean;
  onClose: () => void;
  projectId?: string;
  initialName?: string;
  initialDescription?: string;
  onCreated?: (project: ProjectSummary) => void;
  onUpdated?: (project: ProjectDetail) => void;
}

interface FormNotice {
  tone: 'error' | 'info';
  message: string;
}

function ProjectFormDialog({
  mode,
  isOpen,
  onClose,
  projectId,
  initialName = '',
  initialDescription = '',
  onCreated,
  onUpdated,
}: ProjectFormModalBaseProps) {
  const isEdit = mode === 'edit';
  const { showToast } = useToast();
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [errors, setErrors] = useState<{ name?: string; description?: string }>({});
  const [notice, setNotice] = useState<FormNotice | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) {
      setName(initialName);
      setDescription(initialDescription);
      setErrors({});
      setNotice(null);
      setIsSubmitting(false);
    }
  }, [initialDescription, initialName, isOpen]);

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  const handleNameBlur = () => {
    const trimmed = name.trim();
    if (trimmed !== name) {
      setName(trimmed);
    }
    if (trimmed.length > 0 || errors.name) {
      const next = validateProjectName(trimmed);
      setErrors((prev) => ({ ...prev, name: next || undefined }));
    }
  };

  const handleDescriptionBlur = () => {
    if (description.length > 0 || errors.description) {
      const next = validateProjectDescription(description);
      setErrors((prev) => ({ ...prev, description: next || undefined }));
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const trimmedName = name.trim();
    if (trimmedName !== name) {
      setName(trimmedName);
    }

    const nameError = validateProjectName(trimmedName);
    const descriptionError = validateProjectDescription(description);

    if (nameError || descriptionError) {
      setErrors({
        name: nameError || undefined,
        description: descriptionError || undefined,
      });
      setNotice({
        tone: 'error',
        message: 'Please correct the highlighted fields before continuing.',
      });
      if (nameError) {
        nameRef.current?.focus();
      } else {
        descriptionRef.current?.focus();
      }
      return;
    }

    const trimmedDescription = description.trim();
    const payload = {
      name: trimmedName,
      description: trimmedDescription.length > 0 ? trimmedDescription : null,
    };

    setErrors({});
    setNotice(null);
    setIsSubmitting(true);

    try {
      if (isEdit) {
        if (!projectId) {
          throw new Error('Project ID is required to update project details.');
        }
        const updated = await projectService.updateProject(projectId, payload);
        showToast({
          variant: 'success',
          title: 'Project updated',
          message: `"${updated.name}" details have been saved.`,
        });
        onClose();
        onUpdated?.(updated);
      } else {
        const created = await projectService.createProject(payload);
        showToast({
          variant: 'success',
          title: 'Project created',
          message: `"${created.name}" is ready.`,
        });
        onClose();
        onCreated?.(created);
      }
    } catch (error) {
      if (error instanceof ApiClientError) {
        const serverNameError = error.fieldErrors.name;
        const serverDescriptionError = error.fieldErrors.description;
        if (serverNameError || serverDescriptionError) {
          setErrors({
            name: serverNameError,
            description: serverDescriptionError,
          });
          if (serverNameError) {
            nameRef.current?.focus();
          } else if (serverDescriptionError) {
            descriptionRef.current?.focus();
          }
        }
        setNotice({
          tone: 'error',
          message: error.message || 'Unable to save project changes. Please try again.',
        });
      } else {
        setNotice({
          tone: 'error',
          message: 'Unable to save project changes right now. Please try again.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={isEdit ? 'Edit project details' : 'Create new project'}
      subtitle={
        isEdit
          ? 'Update the project title and summary visible to project members.'
          : 'Start a shared workspace for tasks and team collaboration.'
      }
      size="md"
      closeOnBackdropClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
      hideCloseButton={isSubmitting}
      initialFocusRef={nameRef}
      footer={
        <>
          <Button variant="secondary" disabled={isSubmitting} onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form={isEdit ? 'edit-project-form' : 'create-project-form'}
            variant="primary"
            isLoading={isSubmitting}
            loadingText={isEdit ? 'Saving...' : 'Creating...'}
          >
            {isEdit ? 'Save Changes' : 'Create Project'}
          </Button>
        </>
      }
    >
      <form
        id={isEdit ? 'edit-project-form' : 'create-project-form'}
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        noValidate
        className="space-y-4"
      >
        {notice ? (
          <div
            role={notice.tone === 'error' ? 'alert' : 'status'}
            aria-live={notice.tone === 'error' ? 'assertive' : 'polite'}
            className={
              notice.tone === 'error'
                ? 'flex items-start gap-2.5 rounded-[8px] border border-semantic-error-border bg-semantic-error-bg px-3.5 py-3 text-sm text-semantic-error'
                : 'flex items-start gap-2.5 rounded-[8px] border border-semantic-info-border bg-semantic-info-bg px-3.5 py-3 text-sm text-semantic-info'
            }
          >
            {notice.tone === 'error' ? (
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <InfoCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{notice.message}</span>
          </div>
        ) : null}

        <FormField
          label="Project name"
          required
          hint="2 to 100 characters."
          error={errors.name}
        >
          <Input
            ref={nameRef}
            name="name"
            type="text"
            minLength={PROJECT_LIMITS.nameMin}
            maxLength={PROJECT_LIMITS.nameMax}
            value={name}
            disabled={isSubmitting}
            placeholder="e.g. Mobile App MVP"
            onChange={(event) => {
              const next = event.target.value;
              setName(next);
              if (notice) {
                setNotice(null);
              }
              if (errors.name) {
                setErrors((prev) => ({ ...prev, name: validateProjectName(next) || undefined }));
              }
            }}
            onBlur={handleNameBlur}
          />
        </FormField>

        <FormField
          label="Description"
          hint={`Optional summary (up to ${PROJECT_LIMITS.descriptionMax} characters).`}
          error={errors.description}
        >
          <Textarea
            ref={descriptionRef}
            name="description"
            rows={4}
            maxLength={PROJECT_LIMITS.descriptionMax}
            value={description}
            disabled={isSubmitting}
            placeholder="Add a concise summary of what this project aims to achieve."
            onChange={(event) => {
              const next = event.target.value;
              setDescription(next);
              if (notice) {
                setNotice(null);
              }
              if (errors.description) {
                setErrors((prev) => ({
                  ...prev,
                  description: validateProjectDescription(next) || undefined,
                }));
              }
            }}
            onBlur={handleDescriptionBlur}
          />
        </FormField>

        {!isEdit ? (
          <div className="flex items-start gap-2.5 rounded-[8px] border border-border-soft bg-canvas px-3.5 py-3 text-xs leading-relaxed text-slate-text">
            <InfoCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-semantic-info" />
            <span>
              You will be assigned as the Project Owner and can add teammates by exact registered
              email afterwards.
            </span>
          </div>
        ) : null}
      </form>
    </Modal>
  );
}

export interface CreateProjectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated?: (project: ProjectSummary) => void;
}

export function CreateProjectDialog({ isOpen, onClose, onCreated }: CreateProjectDialogProps) {
  return (
    <ProjectFormDialog
      mode="create"
      isOpen={isOpen}
      onClose={onClose}
      onCreated={onCreated}
    />
  );
}

export interface EditProjectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  project: Pick<ProjectDetail, 'id' | 'name' | 'description'>;
  onUpdated?: (project: ProjectDetail) => void;
}

export function EditProjectDialog({
  isOpen,
  onClose,
  project,
  onUpdated,
}: EditProjectDialogProps) {
  return (
    <ProjectFormDialog
      mode="edit"
      isOpen={isOpen}
      onClose={onClose}
      projectId={project.id}
      initialName={project.name}
      initialDescription={project.description ?? ''}
      onUpdated={onUpdated}
    />
  );
}
