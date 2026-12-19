import { Clock } from 'lucide-react';
import { getTimeRemaining } from '../utils/format';

const STATUS_CONFIG = {
  available: { label: 'Available', classes: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  reserved: { label: 'Fully Reserved', classes: 'bg-amber-100 text-amber-800 border-amber-200' },
  completed: { label: 'Completed', classes: 'bg-forest-100 text-forest-800 border-forest-200' },
  expired: { label: 'Expired', classes: 'bg-stone-200 text-stone-700 border-stone-300' },
  pending: { label: 'Pending Donor', classes: 'bg-amber-100 text-amber-800 border-amber-200' },
  confirmed: { label: 'Confirmed', classes: 'bg-sky-100 text-sky-800 border-sky-200' },
  picked_up: { label: 'Picked Up', classes: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  cancelled: { label: 'Cancelled', classes: 'bg-stone-200 text-stone-700 border-stone-300' },
  rejected: { label: 'Rejected', classes: 'bg-red-100 text-red-800 border-red-200' },
};

export function StatusBadge({ status }) {
  const cfg = STATUS_CONFIG[status] || {
    label: status,
    classes: 'bg-stone-100 text-stone-700 border-stone-200',
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.classes}`}
    >
      {cfg.label}
    </span>
  );
}

export function ExpiryBadge({ expiresAt, status }) {
  if (status === 'completed') return null;
  const info = getTimeRemaining(expiresAt);

  const classes = info.expired
    ? 'bg-stone-800/90 text-white'
    : info.urgent
      ? 'bg-amber-600/95 text-white'
      : 'bg-white/95 text-forest-800';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold shadow-sm backdrop-blur ${classes}`}
    >
      <Clock className="h-3.5 w-3.5" />
      {info.label}
    </span>
  );
}
