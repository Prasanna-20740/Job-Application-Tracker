import { memo } from 'react';
import PropTypes from 'prop-types';
import {
  Building2,
  CalendarDays,
  BriefcaseBusiness,
  Trash2,
} from 'lucide-react';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const STATUSES = ['APPLIED', 'PHONE_SCREEN', 'INTERVIEW', 'OFFER', 'REJECTED'];

const STATUS_STYLES = {
  APPLIED: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  PHONE_SCREEN:
    'bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300',
  INTERVIEW:
    'bg-yellow-100 text-yellow-700 dark:bg-yellow-950 dark:text-yellow-300',
  OFFER: 'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300',
  REJECTED: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
};

function ApplicationCard({ application, onStatusChange, onDelete }) {
  const statusLabel = application.status.replaceAll('_', ' ');

  return (
    <article className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Building2 className="size-5" />
          </div>

          <div className="min-w-0">
            <h3 className="truncate font-semibold text-foreground">
              {application.company}
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Job Application
            </p>
          </div>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
            STATUS_STYLES[application.status] ||
            'bg-muted text-muted-foreground'
          }`}
        >
          {statusLabel}
        </span>
      </div>

      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm">
          <BriefcaseBusiness className="size-4 text-muted-foreground" />
          <span className="text-muted-foreground">Role:</span>
          <span className="font-medium text-foreground">
            {application.role}
          </span>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <CalendarDays className="size-4 text-muted-foreground" />
          <span className="text-muted-foreground">Applied:</span>
          <span className="font-medium text-foreground">
            {application.applied_date || 'Not specified'}
          </span>
        </div>
      </div>

      <div className="border-t border-border pt-4">
        <label className="mb-2 block text-xs font-medium text-muted-foreground">
          Update application status
        </label>

        <Select
          value={application.status}
          onValueChange={(newStatus) =>
            onStatusChange(newStatus, application.id)
          }
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>

          <SelectContent>
            {STATUSES.map((status) => (
              <SelectItem key={status} value={status}>
                {status.replaceAll('_', ' ')}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="border-t border-border pt-4">
        <button
          type="button"
          onClick={() => {
            const confirmed = window.confirm(
              `Are you sure you want to delete the application at ${application.company}?`,
            );

            if (confirmed) {
              onDelete(application.id);
            }
          }}
          className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-destructive transition-colors hover:bg-destructive/10"
          aria-label={`Delete ${application.company} application`}
        >
          <Trash2 className="size-4" />
          Delete Application
        </button>
      </div>
    </article>
  );
}

ApplicationCard.propTypes = {
  application: PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
    company: PropTypes.string.isRequired,
    role: PropTypes.string.isRequired,
    status: PropTypes.string.isRequired,
    applied_date: PropTypes.string,
  }).isRequired,
  onStatusChange: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
};

export default memo(ApplicationCard);
