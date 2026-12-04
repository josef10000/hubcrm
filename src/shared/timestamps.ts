import type { TimestampValue } from '../../shared/types';

/** Convert Firestore, Date, ISO string and numeric timestamps to milliseconds. */
export function timestampToMillis(value: TimestampValue | null | undefined): number {
  if (value == null) return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') {
    const numericValue = Number(value);
    if (Number.isFinite(numericValue) && value.trim() !== '') return numericValue;
    const parsedValue = Date.parse(value);
    return Number.isFinite(parsedValue) ? parsedValue : 0;
  }
  if (value instanceof Date) {
    const milliseconds = value.getTime();
    return Number.isFinite(milliseconds) ? milliseconds : 0;
  }
  if (typeof value.toMillis === 'function') {
    const milliseconds = value.toMillis();
    return Number.isFinite(milliseconds) ? milliseconds : 0;
  }
  if (typeof value.toDate === 'function') {
    const milliseconds = value.toDate().getTime();
    return Number.isFinite(milliseconds) ? milliseconds : 0;
  }
  return value.seconds * 1000 + value.nanoseconds / 1_000_000;
}

export function timestampToDate(value: TimestampValue | null | undefined): Date {
  return new Date(timestampToMillis(value));
}
