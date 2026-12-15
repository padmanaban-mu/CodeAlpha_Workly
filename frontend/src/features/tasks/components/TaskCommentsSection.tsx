import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { LoadingState } from '@/components/LoadingState';
import { RoleBadge } from '@/components/domain';
import {
  AlertCircleIcon,
  Avatar,
  Badge,
  Button,
  ConfirmationDialog,
  EmptyState,
  ErrorState,
  FormField,
  Textarea,
} from '@/components/ui';
import { ApiClientError } from '@/services';
import type { TaskComment } from '@/types/task';
import { TASK_LIMITS, validateCommentContent } from '../taskValidation';

export interface TaskCommentsSectionProps {
  taskId: string;
  comments: readonly TaskComment[];
  totalCount: number;
  hasMore?: boolean;
  isLoading?: boolean;
  isLoadingMore?: boolean;
  loadError?: ApiClientError | null;
  onRetryLoad?: () => void;
  onLoadMore?: () => void;
  onAddComment: (taskId: string, content: string) => Promise<void>;
  onDeleteComment: (taskId: string, commentId: string) => Promise<void>;
}

const COMMENT_TIME_FORMATTER = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

function formatTimestamp(isoTimestamp: string): string {
  const parsed = new Date(isoTimestamp);
  return Number.isNaN(parsed.getTime()) ? isoTimestamp : COMMENT_TIME_FORMATTER.format(parsed);
}

/**
 * Chronological task discussion thread and IME-safe comment composer connected to live comment APIs.
 * Comment editing is omitted per approved MVP scope.
 */
export function TaskCommentsSection({
  taskId,
  comments,
  totalCount,
  hasMore = false,
  isLoading = false,
  isLoadingMore = false,
  loadError = null,
  onRetryLoad,
  onLoadMore,
  onAddComment,
  onDeleteComment,
}: TaskCommentsSectionProps) {
  const [draft, setDraft] = useState('');
  const [commentError, setCommentError] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [pendingDeleteComment, setPendingDeleteComment] = useState<TaskComment | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setDraft('');
    setCommentError('');
    setIsPosting(false);
    setPendingDeleteComment(null);
    setIsDeleting(false);
    setDeleteError('');
  }, [taskId]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isPosting) {
      return;
    }

    const validationError = validateCommentContent(draft);
    if (validationError) {
      setCommentError(validationError);
      textareaRef.current?.focus();
      return;
    }

    const cleanContent = draft.trim();
    setCommentError('');
    setIsPosting(true);

    try {
      await onAddComment(taskId, cleanContent);
      setDraft('');
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.fieldErrors.content || error.message
          : 'Unable to post your comment right now. Please try again.';
      setCommentError(message);
      textareaRef.current?.focus();
    } finally {
      setIsPosting(false);
    }
  };

  const handleComposerKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      if (event.nativeEvent.isComposing) {
        return;
      }
      event.preventDefault();
      formRef.current?.requestSubmit();
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteComment || isDeleting) {
      return;
    }
    setIsDeleting(true);
    setDeleteError('');
    try {
      await onDeleteComment(taskId, pendingDeleteComment.id);
      setPendingDeleteComment(null);
    } catch (error) {
      setDeleteError(
        error instanceof ApiClientError
          ? error.message
          : 'Unable to delete this comment right now. Please try again.',
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const remainingCount = Math.max(0, totalCount - comments.length);

  return (
    <section aria-labelledby="task-discussion-heading" className="space-y-4">
      <div className="flex items-center gap-2.5">
        <h2
          id="task-discussion-heading"
          className="font-heading text-base font-semibold text-dark-text"
        >
          Discussion
        </h2>
        <Badge tone="neutral" shape="pill" size="sm" className="tabular-nums">
          {totalCount}
        </Badge>
      </div>

      {isLoading && comments.length === 0 ? (
        <LoadingState variant="skeleton" skeletonRows={2} label="Loading comments..." />
      ) : loadError && comments.length === 0 ? (
        <ErrorState
          statusCode={loadError.status || 503}
          title="Unable to load comments"
          message={loadError.message || 'Task comments could not be loaded right now.'}
          onRetry={onRetryLoad}
        />
      ) : comments.length === 0 ? (
        <EmptyState
          compact
          title="No comments yet"
          description="Share a progress update, question, or handoff note for your teammates below."
          className="border-dashed bg-canvas/55 shadow-none"
        />
      ) : (
        <div className="space-y-3">
          <ul aria-label="Task comments" className="space-y-3">
            {comments.map((comment) => (
              <li
                key={comment.id}
                className="rounded-[10px] border border-border-soft bg-canvas/60 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar name={comment.author.fullName} size="sm" decorative />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-dark-text">
                          {comment.author.fullName}
                        </span>
                        {comment.author.role ? (
                          <RoleBadge role={comment.author.role} />
                        ) : (
                          <Badge tone="neutral" shape="pill" size="sm">
                            Former Member
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-text tabular-nums">
                        {formatTimestamp(comment.createdAt)}
                      </p>
                    </div>
                  </div>

                  {comment.canDelete ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete comment by ${comment.author.fullName}`}
                      onClick={() => {
                        setDeleteError('');
                        setPendingDeleteComment(comment);
                      }}
                      className="text-semantic-error hover:bg-semantic-error-bg hover:text-semantic-error"
                    >
                      Delete
                    </Button>
                  ) : null}
                </div>

                <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-dark-text">
                  {comment.content}
                </p>
              </li>
            ))}
          </ul>

          {loadError ? (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-semantic-error-border bg-semantic-error-bg px-3.5 py-2.5 text-xs text-semantic-error"
            >
              <span>{loadError.message || 'Could not load additional comments.'}</span>
              {onRetryLoad ? (
                <Button variant="secondary" size="sm" onClick={onRetryLoad}>
                  Retry
                </Button>
              ) : null}
            </div>
          ) : null}

          {hasMore && onLoadMore ? (
            <div className="flex justify-center pt-1">
              <Button
                variant="secondary"
                size="sm"
                isLoading={isLoadingMore}
                loadingText="Loading..."
                onClick={onLoadMore}
              >
                {remainingCount > 0
                  ? `Load more comments (${remainingCount} remaining)`
                  : 'Load more comments'}
              </Button>
            </div>
          ) : null}
        </div>
      )}

      <form
        ref={formRef}
        onSubmit={(event) => {
          void handleSubmit(event);
        }}
        noValidate
        className="space-y-3 pt-1"
      >
        <FormField
          label="Add a comment"
          hint="Press Ctrl/Cmd + Enter or click Post Comment. Maximum 2000 characters."
          error={commentError}
        >
          <Textarea
            ref={textareaRef}
            name="comment"
            rows={3}
            maxLength={TASK_LIMITS.commentMax}
            value={draft}
            disabled={isPosting}
            placeholder="Write a comment or update for your team..."
            onKeyDown={handleComposerKeyDown}
            onChange={(event) => {
              const next = event.target.value;
              setDraft(next);
              if (commentError) {
                setCommentError(validateCommentContent(next));
              }
            }}
          />
        </FormField>

        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isPosting}
            loadingText="Posting..."
          >
            Post Comment
          </Button>
        </div>
      </form>

      <ConfirmationDialog
        isOpen={Boolean(pendingDeleteComment)}
        onCancel={() => {
          if (!isDeleting) {
            setDeleteError('');
            setPendingDeleteComment(null);
          }
        }}
        onConfirm={() => {
          void handleConfirmDelete();
        }}
        title="Delete comment?"
        description={
          <div className="space-y-2.5">
            {deleteError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-[8px] border border-semantic-error-border bg-semantic-error-bg px-3 py-2 text-xs text-semantic-error"
              >
                <AlertCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{deleteError}</span>
              </div>
            ) : null}
            <p>This permanently removes the comment from the task discussion.</p>
          </div>
        }
        confirmLabel="Delete Comment"
        variant="destructive"
        isLoading={isDeleting}
      />
    </section>
  );
}
