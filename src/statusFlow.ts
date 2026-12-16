// The ticket pipeline's full, fixed status set. Nobody picks these by hand -
// every one is the system-assigned result of a specific action. Used for
// filter dropdowns now that there's no editable Statuses master.
export const TICKET_STATUSES = [
  'Unassigned',
  'Version Tagged',
  'Not Estimated',
  'Estimated',
  'Scheduled',
  'Under Development',
  'Hold',
  'Code Review & Merge',
  'Development Completed',
  'Under Testing',
  'Development Testing In Progress',
  'Testing Completed',
  'Declined',
  'Released',
] as const;

export type TicketStatus = (typeof TICKET_STATUSES)[number];

// Statuses that still need forward action from someone - used for dashboard
// "how much is left" counts and dev-in-flight filters.
export const ACTIVE_DEV_STATUSES: TicketStatus[] = [
  'Not Estimated', 'Estimated', 'Scheduled', 'Under Development', 'Hold', 'Development Testing In Progress',
];

export const PAST_DEV_STATUSES: TicketStatus[] = [
  'Code Review & Merge', 'Development Completed', 'Under Testing', 'Testing Completed', 'Released',
];

export const TERMINAL_STATUSES: TicketStatus[] = ['Released', 'Declined'];

export const NEEDS_REWORK_STATUS: TicketStatus = 'Development Testing In Progress';
