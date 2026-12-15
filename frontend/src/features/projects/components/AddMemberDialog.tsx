import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircleIcon,
  Button,
  FormField,
  InfoCircleIcon,
  Input,
  Modal,
  useToast,
} from '@/components/ui';
import { ApiClientError, projectService } from '@/services';
import type { ProjectMember } from '@/types/project';
import { PROJECT_LIMITS, validateMemberEmail } from '../projectValidation';

export interface AddMemberDialogProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
  onMemberAdded?: (member: ProjectMember) => void;
}

interface MemberDialogNotice {
  tone: 'error' | 'warning' | 'info';
  message: string;
}

/**
 * Owner-only modal allowing addition of an existing registered WORKLY user by exact email address.
 * Never exposes a public user directory or autocomplete suggestions.
 */
export function AddMemberDialog({
  isOpen,
  onClose,
  projectId,
  projectName,
  onMemberAdded,
}: AddMemberDialogProps) {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [notice, setNotice] = useState<MemberDialogNotice | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setEmail('');
      setEmailError(undefined);
      setNotice(null);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  const handleBlur = () => {
    const trimmed = email.trim();
    if (trimmed !== email) {
      setEmail(trimmed);
    }
    if (trimmed.length > 0 || emailError) {
      const next = validateMemberEmail(trimmed);
      setEmailError(next || undefined);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) {
      return;
    }

    const normalized = email.trim().toLowerCase();
    if (normalized !== email) {
      setEmail(normalized);
    }

    const validationError = validateMemberEmail(normalized);
    if (validationError) {
      setEmailError(validationError);
      setNotice({
        tone: 'error',
        message: 'Enter a valid registered WORKLY email address.',
      });
      emailRef.current?.focus();
      return;
    }

    setEmailError(undefined);
    setNotice(null);
    setIsSubmitting(true);

    try {
      const addedMember = await projectService.addMember(projectId, { email: normalized });
      showToast({
        variant: 'success',
        title: 'Member added',
        message: `${addedMember.fullName} added to ${projectName}.`,
      });
      onClose();
      onMemberAdded?.(addedMember);
    } catch (error) {
      if (error instanceof ApiClientError) {
        const message = error.message || 'Unable to add this member right now.';
        if (error.status === 409 || error.code === 'ALREADY_PROJECT_MEMBER') {
          setEmailError(message);
          setNotice({ tone: 'warning', message });
          emailRef.current?.focus();
        } else if (error.status === 404 || error.code === 'USER_NOT_FOUND') {
          setEmailError(message);
          setNotice({ tone: 'error', message });
          emailRef.current?.focus();
        } else if (error.fieldErrors.email) {
          setEmailError(error.fieldErrors.email);
          setNotice({ tone: 'error', message });
          emailRef.current?.focus();
        } else {
          setNotice({ tone: 'error', message });
        }
      } else {
        setNotice({
          tone: 'error',
          message: 'Unable to add member right now. Please try again.',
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
      title="Add project member"
      subtitle={`Add an existing WORKLY user to ${projectName} by exact email address.`}
      size="sm"
      closeOnBackdropClick={!isSubmitting}
      closeOnEscape={!isSubmitting}
      hideCloseButton={isSubmitting}
      initialFocusRef={emailRef}
      footer={
        <>
          <Button variant="secondary" disabled={isSubmitting} onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="add-member-form"
            variant="primary"
            isLoading={isSubmitting}
            loadingText="Adding member..."
          >
            Add Member
          </Button>
        </>
      }
    >
      <form
        id="add-member-form"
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
                : notice.tone === 'warning'
                  ? 'flex items-start gap-2.5 rounded-[8px] border border-semantic-warning-border bg-semantic-warning-bg px-3.5 py-3 text-sm text-semantic-warning'
                  : 'flex items-start gap-2.5 rounded-[8px] border border-semantic-info-border bg-semantic-info-bg px-3.5 py-3 text-sm text-semantic-info'
            }
          >
            {notice.tone === 'info' ? (
              <InfoCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{notice.message}</span>
          </div>
        ) : null}

        <FormField
          label="Member email address"
          required
          hint="Enter the exact email used when they registered in WORKLY."
          error={emailError}
        >
          <Input
            ref={emailRef}
            name="email"
            type="email"
            autoComplete="off"
            maxLength={PROJECT_LIMITS.emailMax}
            value={email}
            disabled={isSubmitting}
            placeholder="teammate@company.com"
            onChange={(event) => {
              const next = event.target.value;
              setEmail(next);
              if (notice) {
                setNotice(null);
              }
              if (emailError) {
                setEmailError(validateMemberEmail(next) || undefined);
              }
            }}
            onBlur={handleBlur}
          />
        </FormField>

        <div className="flex items-start gap-2.5 rounded-[8px] border border-border-soft bg-canvas px-3.5 py-3 text-xs leading-relaxed text-slate-text">
          <InfoCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-semantic-info" />
          <span>
            Added teammates receive standard Member access. WORKLY does not expose a public user
            directory or send external invite links.
          </span>
        </div>
      </form>
    </Modal>
  );
}
