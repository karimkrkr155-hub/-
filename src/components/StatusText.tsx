import type { ExecutionStatus, ToolAvailability } from '../types/engineering';
import { AVAILABILITY_LABELS_AR, STATUS_LABELS_AR } from '../data/engineeringData';

const STATUS_COLOR_MAP: Record<ExecutionStatus, string> = {
  Completed: 'text-[#15803D]',
  'In Progress': 'text-[#1D4ED8]',
  'Not Started': 'text-[#475569]',
  'Requires Configuration': 'text-[#B45309]',
  'Requires Hardware': 'text-[#9A3412]',
  Blocked: 'text-[#B91C1C]',
  Failed: 'text-[#B91C1C]',
};

const AVAILABILITY_COLOR_MAP: Record<ToolAvailability, string> = {
  available_now: 'text-[#15803D]',
  cli_only: 'text-[#1D4ED8]',
  needs_install_or_config: 'text-[#B45309]',
  needs_account_or_billing_review: 'text-[#B45309]',
  requires_hardware: 'text-[#9A3412]',
  not_started: 'text-[#475569]',
};

export function StatusText({ status }: { status: ExecutionStatus }) {
  return (
    <span className={`font-medium whitespace-nowrap ${STATUS_COLOR_MAP[status]}`}>
      {STATUS_LABELS_AR[status]}
    </span>
  );
}

export function AvailabilityText({ availability }: { availability: ToolAvailability }) {
  return (
    <span className={`font-medium whitespace-nowrap ${AVAILABILITY_COLOR_MAP[availability]}`}>
      {AVAILABILITY_LABELS_AR[availability]}
    </span>
  );
}
