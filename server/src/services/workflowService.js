export const STATUSES = ['incoming', 'triaged', 'in_progress', 'in_review', 'resolved', 'closed'];

export const ROLES = ['ops', 'tech', 'lead'];

export const ROLE_TRANSITIONS = {
  ops: {
    incoming: ['triaged', 'in_progress'],
    triaged: ['in_progress', 'closed'],
    in_progress: [],
    in_review: ['resolved', 'in_progress'],
    resolved: ['incoming', 'closed'],
    closed: []
  },
  tech: {
    incoming: [],
    triaged: ['in_progress'],
    in_progress: ['in_review', 'resolved', 'triaged'],
    in_review: ['in_progress', 'resolved'],
    resolved: [],
    closed: []
  },
  lead: {
    incoming: ['triaged', 'in_progress', 'closed'],
    triaged: ['incoming', 'in_progress', 'in_review', 'resolved', 'closed'],
    in_progress: ['triaged', 'in_review', 'resolved', 'closed'],
    in_review: ['in_progress', 'resolved', 'closed'],
    resolved: ['in_progress', 'closed', 'incoming'],
    closed: ['triaged', 'incoming']
  }
};

export function getAllowedTransitions(role, currentStatus) {
  const roleMap = ROLE_TRANSITIONS[role];
  if (!roleMap) {
    return [];
  }
  return roleMap[currentStatus] || [];
}

export function validateTransition(role, fromStatus, toStatus) {
  if (!STATUSES.includes(toStatus)) {
    return { allowed: false, statusCode: 400, reason: 'Unsupported status target' };
  }
  if (!STATUSES.includes(fromStatus)) {
    return { allowed: false, statusCode: 400, reason: 'Unsupported current status' };
  }
  if (fromStatus === toStatus) {
    return { allowed: false, statusCode: 400, reason: 'Ticket is already in that status' };
  }

  const allowedForRole = getAllowedTransitions(role, fromStatus);
  if (allowedForRole.includes(toStatus)) {
    return { allowed: true };
  }

  const anyRoleCanTransition = ROLES.some((r) => getAllowedTransitions(r, fromStatus).includes(toStatus));
  if (anyRoleCanTransition) {
    return {
      allowed: false,
      statusCode: 403,
      reason: `Role ${role} cannot move a ticket from ${fromStatus} to ${toStatus}`
    };
  }

  return {
    allowed: false,
    statusCode: 400,
    reason: `Invalid workflow transition from ${fromStatus} to ${toStatus}`
  };
}
