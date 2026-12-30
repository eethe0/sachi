import { dailyTotals, dayOf, type Tracker } from './tracker';

/** Time windows, shortest to longest. The long ones are whole weeks, since their bars are. */
const SPANS = [
    { id: '7d', label: '7 days', days: 7 },
    { id: '15d', label: '15 days', days: 15 },
    { id: '30d', label: '30 days', days: 30 },
    { id: '3m', label: '3 months', days: 13 * 7 },
    { id: '6m', label: '6 months', days: 26 * 7 },
    { id: '1y', label: '1 year', days: 52 * 7 },
    { id: 'all', label: 'all time', days: Infinity },
] as const;
export type SpanId = typeof SPANS[number]['id'];

const MAX_BARS = 53;

const indexOf = (tracker: Tracker) => SPANS.findIndex(s => s.id === (tracker.span ?? '30d'));

/** The window `step` places longer (or shorter, if negative), or undefined past either end. */
export const spanBeside = (tracker: Tracker, step: number): SpanId | undefined => SPANS[indexOf(tracker) + step]?.id;

/** The tracker's window, with its length in days: all time goes back to its creation, a week at least. */
export function spanOf(tracker: Tracker, now: number): { label: string; days: number } {
    const { label, days } = SPANS[indexOf(tracker)]!;
    const age = dayOf(now) - dayOf(tracker.created) + 1;
    return { label, days: days === Infinity ? Math.max(7, age) : days };
}

/** Totals over the last `days` days: one per day if they fit in MAX_BARS, else one per week, or several weeks. */
export function barTotals(tracker: Tracker, days: number, now: number): number[] {
    const size = days <= MAX_BARS ? 1 : 7 * Math.ceil(days / (7 * MAX_BARS));
    const count = Math.ceil(days / size);
    const daily = dailyTotals(tracker, count * size, now);
    return Array.from({ length: count }, (_, i) =>
        daily.slice(i * size, (i + 1) * size).reduce((sum, n) => sum + n, 0));
}
