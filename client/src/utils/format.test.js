import { describe, expect, it } from 'vitest';
import { formatPickupWindow, getTimeRemaining, toLocalDateTimeInput } from './format';

describe('format utilities', () => {
  it('marks past timestamps as expired', () => {
    const result = getTimeRemaining(new Date(Date.now() - 60_000).toISOString());
    expect(result.expired).toBe(true);
    expect(result.label).toBe('Expired');
  });

  it('flags timestamps within 4 hours as urgent', () => {
    const result = getTimeRemaining(new Date(Date.now() + 90 * 60_000).toISOString());
    expect(result.expired).toBe(false);
    expect(result.urgent).toBe(true);
    expect(result.label).toContain('h');
  });

  it('formats same-day pickup window cleanly', () => {
    const start = new Date(2026, 5, 10, 14, 0);
    const end = new Date(2026, 5, 10, 17, 30);
    const label = formatPickupWindow(start, end);
    expect(label).toContain('–');
  });

  it('formats datetime-local input string correctly', () => {
    const value = toLocalDateTimeInput(new Date(2026, 0, 5, 9, 4));
    expect(value).toBe('2026-01-05T09:04');
  });
});
