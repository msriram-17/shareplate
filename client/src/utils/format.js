export function getTimeRemaining(expiresAt) {
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  if (diffMs <= 0) {
    return { expired: true, urgent: false, label: 'Expired' };
  }

  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  let label;
  if (days >= 1) {
    label = `${days}d ${hours}h left`;
  } else if (hours >= 1) {
    label = `${hours}h ${minutes}m left`;
  } else {
    label = `${Math.max(1, minutes)}m left`;
  }

  return {
    expired: false,
    urgent: diffMs <= 4 * 60 * 60 * 1000,
    label,
  };
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatPickupWindow(start, end) {
  if (!start || !end) return 'Flexible pickup';
  const startDate = new Date(start);
  const endDate = new Date(end);
  const sameDay = startDate.toDateString() === endDate.toDateString();

  const dayPart = startDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const startTime = startDate.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
  const endTime = endDate.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

  if (sameDay) {
    return `${dayPart}, ${startTime} – ${endTime}`;
  }
  return `${formatDateTime(start)} – ${formatDateTime(end)}`;
}

export function toLocalDateTimeInput(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}
