import type { Display } from './average';
import type { SpanId } from './span';

// What a tracker is, and facts derived from its log. No DOM, no storage.

export interface Entry { at: number; amount: number }

/**
 * Where the average starts to be good, and where it should end up, in `unit`.
 * Their order tells which way is better; the same number twice means exactly that.
 */
export interface Target { from: number; to: number; unit: Display }

/** `created` (a timestamp) is also the id. `color` is an index into the palette in colors.ts. */
export interface Tracker {
    created: number;
    name: string;
    color: number;
    /** At most one entry per day. */
    daily: boolean;
    /** How the average is shown, once chosen. */
    show?: Display;
    /** The time window shown, once chosen. */
    span?: SpanId;
    /** Lights the card up on the way there: see targetProgress. */
    target?: Target;
    logs: Entry[];
}

/** Local calendar day as an integer, so days can be subtracted. */
export function dayOf(time: number): number {
    const d = new Date(time);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
}

function total(entries: Entry[]): number {
    // Rounded so that adding 0.1 ten times gives 1.
    return +entries.reduce((sum, entry) => sum + entry.amount, 0).toFixed(6);
}

/** Days since the last entry, or undefined if there is none. */
export function daysSinceLast({ logs }: Tracker, now: number): number | undefined {
    const last = logs.at(-1);
    return last && dayOf(now) - dayOf(last.at);
}

/** The total of each of the last `count` days, today last. */
export function dailyTotals({ logs }: Tracker, count: number, now: number): number[] {
    const byDay = Map.groupBy(logs, entry => dayOf(entry.at));
    const first = dayOf(now) - count + 1;
    return Array.from({ length: count }, (_, i) => total(byDay.get(first + i) ?? []));
}
