export const STATUS_OPTIONS = [
  { value: 'incoming', label: 'Incoming' },
  { value: 'triaged', label: 'Triaged' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'in_review', label: 'In review' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'closed', label: 'Closed' }
];

export const CATEGORY_OPTIONS = [
  { value: 'infrastructure', label: 'Infrastructure' },
  { value: 'security', label: 'Security' },
  { value: 'data_pipeline', label: 'Data pipeline' },
  { value: 'billing', label: 'Billing' },
  { value: 'access', label: 'Access' },
  { value: 'product', label: 'Product' }
];

export const SEVERITY_OPTIONS = [
  { value: 'outage', label: 'Outage' },
  { value: 'degraded', label: 'Degraded' },
  { value: 'bug', label: 'Bug' },
  { value: 'request', label: 'Request' }
];

export const IMPACT_OPTIONS = [
  { value: 'organization', label: 'Organization' },
  { value: 'department', label: 'Department' },
  { value: 'team', label: 'Team' },
  { value: 'single_user', label: 'Single user' }
];

export const PRIORITY_OPTIONS = [
  { value: 'critical', label: 'Critical' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' }
];

function lookupLabel(options, value) {
  const found = options.find((item) => item.value === value);
  return found ? found.label : value || '';
}

export function getStatusLabel(status) {
  return lookupLabel(STATUS_OPTIONS, status);
}

export function getCategoryLabel(category) {
  return lookupLabel(CATEGORY_OPTIONS, category);
}

export function getSeverityLabel(severity) {
  return lookupLabel(SEVERITY_OPTIONS, severity);
}

export function getImpactLabel(impact) {
  return lookupLabel(IMPACT_OPTIONS, impact);
}

export function getPriorityLabel(priority) {
  return lookupLabel(PRIORITY_OPTIONS, priority);
}

function formatDurationMinutes(totalMinutes) {
  const mins = Math.abs(Math.round(totalMinutes));
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  const remMins = mins % 60;
  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  if (hours > 0) {
    return `${hours}h ${remMins}m`;
  }
  return `${remMins}m`;
}

export function formatSlaRemaining(slaDueAt, status, now = new Date()) {
  if (status === 'resolved' || status === 'closed') {
    return { label: 'Completed', state: 'met' };
  }
  if (!slaDueAt) {
    return { label: 'No SLA', state: 'healthy' };
  }
  const diffMs = new Date(slaDueAt).getTime() - new Date(now).getTime();
  const diffMins = diffMs / 60000;

  if (diffMins < 0) {
    return {
      label: `${formatDurationMinutes(diffMins)} overdue`,
      state: 'breached'
    };
  }
  if (diffMins <= 240) {
    return {
      label: `${formatDurationMinutes(diffMins)} left`,
      state: 'at_risk'
    };
  }
  return {
    label: `${formatDurationMinutes(diffMins)} left`,
    state: 'healthy'
  };
}

export function formatRelativeTime(dateInput, now = new Date()) {
  if (!dateInput) {
    return '';
  }
  const diffMs = Math.max(0, new Date(now).getTime() - new Date(dateInput).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) {
    return `${mins}m ago`;
  }
  const hours = Math.floor(mins / 60);
  if (hours < 24) {
    return `${hours}h ago`;
  }
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function formatShortDate(dateInput) {
  if (!dateInput) {
    return '';
  }
  return new Date(dateInput).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
