import { useRef, useState } from 'react';
import { BrandMark } from '@/components/BrandMark';
import { LoadingState } from '@/components/LoadingState';
import {
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmationDialog,
  Divider,
  DropdownMenu,
  EmptyState,
  ErrorState,
  FormField,
  IconButton,
  Input,
  Label,
  LoadingSpinner,
  Modal,
  PlusIcon,
  Select,
  Textarea,
  Tooltip,
  useToast,
} from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

const STATUS_OPTIONS = [
  { value: 'TODO', label: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'DONE', label: 'Completed' },
] as const;

const SHOWCASE_MEMBERS = [
  { id: '1', name: 'Aarav Patel' },
  { id: '2', name: 'Maya Chen' },
  { id: '3', name: 'Elena Rostova' },
  { id: '4', name: 'Samir Verma' },
  { id: '5', name: 'Noah Brooks' },
] as const;

export function ComponentShowcasePage() {
  useDocumentTitle('Dev Component Showcase');
  const { showToast, clearToasts } = useToast();

  const [projectName, setProjectName] = useState('Website Redesign');
  const [nameError, setNameError] = useState('');
  const [notes, setNotes] = useState('Coordinate Q2 launch deliverables across design and engineering.');
  const [status, setStatus] = useState('IN_PROGRESS');
  const [notifyMembers, setNotifyMembers] = useState(true);
  const [archiveChecked, setArchiveChecked] = useState(false);

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isConfirmBusy, setIsConfirmBusy] = useState(false);
  const [modalTitleInput, setModalTitleInput] = useState('');
  const [lastMenuAction, setLastMenuAction] = useState('None selected yet');
  const [retryCount, setRetryCount] = useState(0);

  const modalInputRef = useRef<HTMLInputElement>(null);

  const handleValidateName = () => {
    if (!projectName.trim()) {
      setNameError('Project name is required.');
    } else if (projectName.trim().length < 2) {
      setNameError('Project name must be at least 2 characters.');
    } else {
      setNameError('');
    }
  };

  const handleSimulateConfirm = () => {
    setIsConfirmBusy(true);
    window.setTimeout(() => {
      setIsConfirmBusy(false);
      setIsConfirmOpen(false);
      showToast({
        variant: 'info',
        title: 'Archive simulation complete',
        message: 'ConfirmationDialog resolved with Cancel-first safe focus.',
      });
    }, 650);
  };

  return (
    <div className="min-h-dvh bg-canvas text-dark-text">
      <a href="#showcase-main" className="skip-link visually-hidden">
        Skip to showcase content
      </a>

      <header
        data-surface="navy"
        className="border-b border-brand-navy-border bg-brand-navy text-surface"
      >
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <BrandMark tone="light" showTagline />
            <Divider orientation="vertical" className="hidden bg-brand-navy-border sm:inline-block" />
            <div className="hidden sm:block">
              <p className="font-heading text-sm font-semibold text-surface">
                Phase 5.2 UI Component Showcase
              </p>
              <p className="text-xs text-brand-mint">Development-only reference route</p>
            </div>
          </div>

          <Badge tone="emerald" shape="chip">
            DEV ONLY
          </Badge>
        </div>
      </header>

      <main
        id="showcase-main"
        tabIndex={-1}
        className="mx-auto max-w-[1200px] space-y-8 px-4 py-8 sm:px-6 lg:px-8"
      >
        <section className="space-y-1">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-dark-text">
            WORKLY Design System &amp; Reusable Primitives
          </h1>
          <p className="max-w-2xl text-sm text-slate-text">
            Isolated preview of form controls, visual primitives, overlays, menus, toast alerts, and
            async workspace states. Not bundled into production routes.
          </p>
        </section>

        {/* Buttons, IconButtons & Tooltips */}
        <Card
          title="Buttons, Icon Buttons & Tooltips"
          subtitle="All five WORKLY action variants, responsive sizes, loading, disabled, and WCAG 1.4.13 top-layer tooltips."
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" leftIcon={<PlusIcon />}>
                Primary Emerald
              </Button>
              <Button variant="secondary">Secondary Outline</Button>
              <Button variant="ghost">Ghost Subtle</Button>
              <Button variant="destructive">Destructive</Button>
              <Button variant="destructive-outline">Destructive Outline</Button>
            </div>

            <Divider />

            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small (36px)</Button>
              <Button size="md">Medium (40px)</Button>
              <Button size="lg">Large (44px)</Button>
              <Button isLoading loadingText="Saving...">
                Save
              </Button>
              <Button disabled>Disabled</Button>
            </div>

            <Divider label="Icon Buttons & Tooltips" />

            <div className="flex flex-wrap items-center gap-3">
              <Tooltip content="Create a new project item" placement="top">
                <IconButton
                  variant="primary"
                  aria-label="Create item"
                  icon={<PlusIcon />}
                  onClick={() =>
                    showToast({
                      variant: 'info',
                      message: 'Tooltip stays open on hover and dismisses cleanly on Escape.',
                    })
                  }
                />
              </Tooltip>

              <Tooltip content="Add collaborator" placement="bottom">
                <IconButton variant="secondary" aria-label="Add collaborator" icon={<PlusIcon />} />
              </Tooltip>

              <IconButton variant="ghost" aria-label="Loading action" isLoading icon={<PlusIcon />} />

              <Tooltip content="Disabled icon button hint" placement="right">
                <IconButton variant="secondary" aria-label="Disabled action" disabled icon={<PlusIcon />} />
              </Tooltip>
            </div>
          </div>
        </Card>

        {/* Form Controls */}
        <Card
          title="Form Controls & Validation States"
          subtitle="Accessible Label, FormField, Input, Textarea, Select, and Checkbox states."
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              handleValidateName();
              showToast({
                variant: nameError ? 'error' : 'success',
                message: nameError
                  ? 'Please resolve form validation errors.'
                  : 'Form inputs validated cleanly.',
              });
            }}
            className="grid gap-6 md:grid-cols-2"
          >
            <FormField
              label="Project Name"
              required
              hint="Clear name visible to teammates (2-100 characters)."
              error={nameError}
            >
              <Input
                name="projectName"
                value={projectName}
                onChange={(event) => {
                  setProjectName(event.target.value);
                  if (nameError) {
                    setNameError('');
                  }
                }}
                onBlur={handleValidateName}
                placeholder="e.g. Mobile Onboarding"
              />
            </FormField>

            <FormField
              label="Explicit Error Input"
              required
              error="No registered WORKLY user found with that email address."
            >
              <Input
                type="email"
                defaultValue="unknown@example.com"
                autoComplete="email"
                spellCheck={false}
              />
            </FormField>

            <FormField label="Read-Only Account Email" hint="Managed by account security.">
              <Input type="email" value="maya.chen@workly.dev" readOnly />
            </FormField>

            <FormField label="Disabled Input">
              <Input value="Locked workspace key" disabled />
            </FormField>

            <FormField label="Task Status" required>
              <Select
                name="status"
                options={STATUS_OPTIONS}
                value={status}
                onChange={(event) => setStatus(event.target.value)}
              />
            </FormField>

            <FormField label="Disabled Select">
              <Select
                name="disabledRole"
                disabled
                defaultValue="OWNER"
                options={[
                  { value: 'OWNER', label: 'Project Owner' },
                  { value: 'MEMBER', label: 'Member' },
                ]}
              />
            </FormField>

            <div className="md:col-span-2">
              <FormField
                label="Description"
                hint="Supports multi-line copy and preserves vertical resize."
              >
                <Textarea
                  name="notes"
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                />
              </FormField>
            </div>

            <div className="space-y-3 md:col-span-2">
              <Label>Notification &amp; Confirmation Preferences</Label>
              <div className="grid gap-3 sm:grid-cols-2">
                <Checkbox
                  label="Send email summary when assigned"
                  description="Only applies to projects you actively belong to."
                  checked={notifyMembers}
                  onChange={(event) => setNotifyMembers(event.target.checked)}
                />
                <Checkbox
                  label="Indeterminate mixed selection"
                  description="Demonstrates native indeterminate visual state."
                  indeterminate
                  checked={archiveChecked}
                  onChange={(event) => setArchiveChecked(event.target.checked)}
                />
                <Checkbox
                  label="Required agreement with error"
                  error="Please confirm membership policy before continuing."
                />
                <Checkbox label="Disabled locked option" disabled checked />
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-3 md:col-span-2">
              <Button
                variant="secondary"
                onClick={() => setNameError('Sample server-side validation message.')}
              >
                Trigger Error
              </Button>
              <Button type="submit">Validate Fields</Button>
            </div>
          </form>
        </Card>

        {/* Badges, Avatars, Dividers & Card Variants */}
        <div className="grid gap-6 lg:grid-cols-2">
          <Card title="Badges & Role Chips" subtitle="Non-color semantic tones and pill/chip shapes.">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="neutral">To Do</Badge>
                <Badge tone="emerald">In Progress</Badge>
                <Badge tone="success">Completed</Badge>
                <Badge tone="warning">Medium Priority</Badge>
                <Badge tone="error">High Priority</Badge>
                <Badge tone="info">Info Hint</Badge>
                <Badge tone="navy">Workspace</Badge>
              </div>
              <Divider />
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="emerald" shape="chip" size="sm">
                  OWNER
                </Badge>
                <Badge tone="neutral" shape="chip" size="sm">
                  MEMBER
                </Badge>
              </div>
            </div>
          </Card>

          <Card
            title="Avatars, Avatar Group & Dividers"
            subtitle="Deterministic WORKLY palette initials with accessible overlap stacks."
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <Avatar name="Aarav Patel" size="xs" />
                <Avatar name="Maya Chen" size="sm" />
                <Avatar name="Elena Rostova" size="md" />
                <Avatar name="Samir Verma" size="lg" />
                <Avatar name="Noah Brooks" size="xl" />
              </div>
              <Divider label="Team Roster Stack" />
              <div className="flex items-center justify-between gap-4">
                <AvatarGroup members={SHOWCASE_MEMBERS} max={3} size="sm" />
                <span className="text-xs font-medium text-slate-text">
                  3 visible + 2 overflow badge
                </span>
              </div>
            </div>
          </Card>
        </div>

        {/* Cards Showcase */}
        <div className="grid gap-6 md:grid-cols-3">
          <Card
            title="Standard Card"
            subtitle="Default #FFFFFF surface with hairline border"
            actions={
              <Badge tone="emerald" shape="chip" size="sm">
                OWNER
              </Badge>
            }
            footer={<span className="text-xs text-slate-text">Updated 2 hours ago</span>}
          >
            <p className="text-sm text-slate-text">
              Structured header, padded content body, and subtle Warm White footer separation.
            </p>
          </Card>

          <Card interactive title="Interactive Hover Card" tone="default">
            <p className="text-sm text-slate-text">
              Hovering elevates border contrast and applies Level 2 WORKLY card shadow.
            </p>
          </Card>

          <Card tone="subtle" title="Subtle Canvas Card">
            <p className="text-sm text-slate-text">
              Warm White subtle background variant for secondary summaries or callouts.
            </p>
          </Card>
        </div>

        {/* Modals, Dropdowns & Toasts */}
        <Card
          title="Overlays, Dropdown Menus & Toast Notifications"
          subtitle="Native `<dialog>` top-layer modals, keyboard-navigable menus, and auto-dismissing live notifications."
        >
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <Button variant="primary" onClick={() => setIsFormModalOpen(true)}>
                Open Modal Dialog
              </Button>
              <Button variant="destructive-outline" onClick={() => setIsConfirmOpen(true)}>
                Open Confirmation Dialog
              </Button>
              <DropdownMenu
                triggerLabel="Task Actions"
                items={[
                  {
                    id: 'edit',
                    label: 'Edit Task Details',
                    shortcut: 'E',
                    onSelect: () => setLastMenuAction('Edit Task Details'),
                  },
                  {
                    id: 'duplicate',
                    label: 'Duplicate Task',
                    shortcut: 'D',
                    onSelect: () => setLastMenuAction('Duplicate Task'),
                  },
                  {
                    id: 'locked',
                    label: 'Owner-Only Archive (Disabled)',
                    disabled: true,
                    onSelect: () => setLastMenuAction('Locked'),
                  },
                  {
                    id: 'delete',
                    label: 'Delete Task',
                    destructive: true,
                    separatorBefore: true,
                    onSelect: () => setIsConfirmOpen(true),
                  },
                ]}
              />
              <DropdownMenu
                triggerVariant="icon"
                triggerAriaLabel="More project options"
                items={[
                  {
                    id: 'overview',
                    label: 'View Project Summary',
                    onSelect: () => setLastMenuAction('View Project Summary'),
                  },
                  {
                    id: 'leave',
                    label: 'Leave Project',
                    destructive: true,
                    separatorBefore: true,
                    onSelect: () => setLastMenuAction('Leave Project'),
                  },
                ]}
              />
              <span className="text-xs font-medium text-slate-text">
                Last menu action: <strong className="text-dark-text">{lastMenuAction}</strong>
              </span>
            </div>

            <Divider label="Toast Notifications" />

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  showToast({
                    variant: 'success',
                    title: 'Project saved',
                    message: 'Changes to Website Redesign are visible to your team.',
                  })
                }
              >
                Show Success Toast
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  showToast({
                    variant: 'info',
                    title: 'Shortcut hint',
                    message: 'Hover or focus a toast to pause its 4s auto-dismiss timer.',
                  })
                }
              >
                Show Info Toast
              </Button>
              <Button
                variant="destructive-outline"
                size="sm"
                onClick={() =>
                  showToast({
                    variant: 'error',
                    title: 'Permission required',
                    message: 'Only the project owner can remove team members.',
                  })
                }
              >
                Show Error Toast
              </Button>
              <Button variant="ghost" size="sm" onClick={clearToasts}>
                Clear Toasts
              </Button>
            </div>
          </div>
        </Card>

        {/* Loading, Empty & Error States */}
        <section className="space-y-4">
          <h2 className="font-heading text-lg font-semibold text-dark-text">
            Feedback &amp; Async States
          </h2>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="flex items-center gap-4 rounded-[12px] border border-border-soft bg-surface p-4">
                <LoadingSpinner size="sm" tone="emerald" />
                <LoadingSpinner size="md" tone="navy" />
                <LoadingSpinner size="lg" tone="muted" label="Loading sample indicators" />
                <span className="text-xs font-medium text-slate-text">
                  Inline spinner sizes (`sm`, `md`, `lg`)
                </span>
              </div>
              <LoadingState variant="skeleton" skeletonRows={3} label="Loading project tasks..." />
            </div>

            <LoadingState label="Loading workspace overview..." />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <EmptyState
              title="No projects yet"
              description="Create a collaborative project to organize tasks, assign team members, and track progress."
              action={
                <Button leftIcon={<PlusIcon />} onClick={() => setIsFormModalOpen(true)}>
                  Create Project
                </Button>
              }
              secondaryAction={<Button variant="secondary">Learn More</Button>}
            />

            <ErrorState
              statusCode={403}
              title="Unable to load project team"
              message={`You do not have permission to view this workspace or your session expired (retries: ${retryCount}).`}
              onRetry={() => {
                setRetryCount((count) => count + 1);
                showToast({
                  variant: 'info',
                  message: `Retry clicked (${retryCount + 1}).`,
                });
              }}
              secondaryAction={<Button variant="ghost" size="sm">Back to Projects</Button>}
            />
          </div>
        </section>
      </main>

      <Modal
        isOpen={isFormModalOpen}
        onClose={() => setIsFormModalOpen(false)}
        title="Create Sample Project"
        subtitle="Demonstrates native <dialog> top-layer modal, Esc dismissal, and initial input focus."
        initialFocusRef={modalInputRef}
        footer={
          <>
            <Button variant="secondary" onClick={() => setIsFormModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setIsFormModalOpen(false);
                showToast({
                  variant: 'success',
                  title: 'Modal submitted',
                  message: modalTitleInput.trim()
                    ? `Sample draft "${modalTitleInput.trim()}" captured.`
                    : 'Sample modal completed.',
                });
              }}
            >
              Create Project
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <FormField label="Project Name" required hint="Focused automatically when modal opens.">
            <Input
              ref={modalInputRef}
              value={modalTitleInput}
              onChange={(event) => setModalTitleInput(event.target.value)}
              placeholder="e.g. Customer Portal Refresh"
            />
          </FormField>
          <FormField label="Summary">
            <Textarea rows={3} placeholder="Short context for your project collaborators..." />
          </FormField>
        </div>
      </Modal>

      <ConfirmationDialog
        isOpen={isConfirmOpen}
        onCancel={() => setIsConfirmOpen(false)}
        onConfirm={handleSimulateConfirm}
        title="Delete sample task?"
        description="Deleting this item removes it from the project board along with any attached discussion comments. Initial focus lands on Cancel to prevent accidental deletion."
        confirmLabel="Delete Task"
        isLoading={isConfirmBusy}
      />
    </div>
  );
}
