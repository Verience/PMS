export function normalizePersonName(raw) {
  return String(raw || '')
    .trim()
    .replace(/\s+/g, ' ');
}

export function personNameError(name) {
  if (!name || name.length < 2) {
    return 'Enter your name (at least 2 characters).';
  }
  if (name.length > 120) {
    return 'Name is too long.';
  }
  if (!/[\p{L}]/u.test(name)) {
    return 'Name should include letters.';
  }
  return null;
}

export function nameInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return 'P';
}

export const PROFILE_STATUS_LABEL = {
  draft: 'Draft',
  under_review: 'In review',
  need_more_documents: 'Needs documents',
  verified: 'Verified',
  rejected: 'Rejected',
  suspended: 'Suspended',
};

export function profileStatusLabel(status) {
  return PROFILE_STATUS_LABEL[status] || 'Draft';
}
