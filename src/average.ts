import { dailyTotals, dayOf, type Tracker } from './tracker';

/** Ways to show the same average, in the order tapping goes through them. */
export const DISPLAYS = ['percent', 'day', 'week', 'gap'] as const;
export type Display = typeof DISPLAYS[number];

/** The text around a number in each display. */
export const UNITS: Record<Display, { before?: string; after: string }> = {
    percent: { after: '%' },
    day: { after: '/ day' },
    week: { after: '/ week' },
    gap: { before: '1 /', after: 'days' },
};

export const displayOf = (tracker: Tracker): Display => tracker.show ?? (tracker.daily ? 'percent' : 'day');

export const displayAfter = (display: Display): Display =>
    DISPLAYS[(DISPLAYS.indexOf(display) + 1) % DISPLAYS.length]!;

/**
 * Average per day over the last `count` days, or undefined when there is no
 * day to count yet. Days before the tracker was created don't count, and today
 * only does once it has an entry: until then it isn't a zero, it isn't over.
 *
 * Shown per week, it is spread over at least 7 days: one entry on the first
 * day is 1 per week so far, not 7.
 */
export function averagePerDay(tracker: Tracker, display: Display, count: number, now: number): number | undefined {
    const age = dayOf(now) - dayOf(tracker.created) + 1;
    const totals = dailyTotals(tracker, Math.max(1, Math.min(count, age)), now);
    if (!totals.at(-1)) totals.pop();
    if (!totals.length) return undefined;
    const days = Math.max(totals.length, display === 'week' ? 7 : 1);
    return totals.reduce((sum, n) => sum + n, 0) / days;
}

const round = (n: number, decimals: number) => n.toLocaleString(undefined, { maximumFractionDigits: decimals });

/** The average as a main number with the text around it. */
export function showAverage(average: number | undefined, display: Display): { before?: string; number: string; after: string } {
    const unit = UNITS[display];
    if (average === undefined) return { ...unit, number: '–' };
    switch (display) {
        case 'percent': return { ...unit, number: round(average * 100, 0) };
        case 'day': return { ...unit, number: round(average, 1) };
        case 'week': return { ...unit, number: round(average * 7, 1) };
        case 'gap': {
            if (!average) return { ...unit, number: '–' };
            const days = 1 / average;
            // Whole days, except for short gaps, where rounding would hide too much.
            const number = days >= 2 ? round(days, 0) : days.toLocaleString(undefined, { maximumSignificantDigits: 2 });
            return { ...unit, number, ...(number === '1' && { after: 'day' }) };
        }
    }
}
