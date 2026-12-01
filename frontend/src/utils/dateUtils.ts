/**
 * Parse an ISO timestamp string from the backend.
 * Spring Boot serializes LocalDateTime in UTC without a trailing 'Z'
 * (e.g. "2026-12-01T18:45:12.123"). Without 'Z', JS Date() treats it as
 * local time instead of UTC. This helper normalizes naive ISO strings as UTC.
 */
export function parseServerDate(iso?: string | null): Date {
  if (!iso) return new Date();
  const trimmed = iso.trim();
  // Already has timezone info ('Z', '+HH:MM', '-HH:MM', or '+HHMM')
  const hasTz = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(trimmed);
  if (hasTz) {
    return new Date(trimmed);
  }
  // If it looks like an ISO datetime ("YYYY-MM-DDTHH:mm:ss..."), treat as UTC
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed)) {
    return new Date(`${trimmed}Z`);
  }
  return new Date(trimmed);
}

export function formatServerTime(iso?: string | null): string {
  if (!iso) return '';
  return parseServerDate(iso).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function timeAgo(iso?: string | null): string {
  if (!iso) return '';
  const diff = Date.now() - parseServerDate(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  if (hrs < 48) return 'Yesterday';
  return parseServerDate(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function getDateGroup(iso: string): string {
  const d = parseServerDate(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return 'Today';
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}
