export function getStatusColor(status: string): string {
  const colors: Record<string, string> = {
    // Ticket pipeline statuses (see src/statusFlow.ts)
    'Unassigned': 'bg-yellow-100 text-yellow-800',
    'Version Tagged': 'bg-orange-100 text-orange-800',
    'Not Estimated': 'bg-indigo-100 text-indigo-800',
    'Estimated': 'bg-cyan-100 text-cyan-800',
    'Scheduled': 'bg-violet-100 text-violet-800',
    'Under Development': 'bg-purple-100 text-purple-800',
    'Hold': 'bg-gray-200 text-gray-700',
    'Code Review & Merge': 'bg-pink-100 text-pink-800',
    'Development Completed': 'bg-blue-100 text-blue-800',
    'Under Testing': 'bg-teal-100 text-teal-800',
    'Development Testing In Progress': 'bg-red-100 text-red-800',
    'Testing Completed': 'bg-lime-100 text-lime-800',
    'Declined': 'bg-gray-100 text-gray-500',
    'Released': 'bg-emerald-100 text-emerald-800',
    // Developer-log (work log / leave) statuses - unrelated domain, kept distinct
    'Completed': 'bg-emerald-100 text-emerald-800',
    'In Progress': 'bg-sky-100 text-sky-800',
    'Logged': 'bg-sky-100 text-sky-800',
    'Approved': 'bg-emerald-100 text-emerald-800',
    'Rejected': 'bg-red-100 text-red-800',
    'General': 'bg-slate-100 text-slate-700',
  };
  return colors[status] || 'bg-gray-100 text-gray-700';
}

export function toISODate(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().split('T')[0];
}
