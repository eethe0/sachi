import { averagePerDay, type Display } from './average';
import { spanOf } from './span';
import type { Tracker } from './tracker';

/** For a target that is a single number: how far off still counts as close, and as exact, as a share of it. */
const CLOSE = 0.1;
const EXACT = 0.01;
/** Absorbs floating point errors, so that landing right on a limit counts. */
const EPSILON = 1e-9;

const perDay = (value: number, unit: Display): number => {
    switch (unit) {
        case 'percent': return value / 100;
        case 'day': return value;
        case 'week': return value / 7;
        case 'gap': return 1 / value;
    }
};

/**
 * How far the average over the tracker's time window has come, from 0 at the
 * target's start to 1 once its goal is met. Undefined before the start, or
 * without a target or an average.
 */
export function targetProgress(tracker: Tracker, now: number): number | undefined {
    const { target } = tracker;
    if (!target) return undefined;
    const average = averagePerDay(tracker, target.unit, spanOf(tracker, now).days, now);
    if (average === undefined) return undefined;

    const from = perDay(target.from, target.unit);
    const to = perDay(target.to, target.unit);
    const off = Math.abs(average - to);
    const progress = from !== to ? (average - from) / (to - from)
        : off <= to * EXACT + EPSILON ? 1
        : 1 - off / (to * CLOSE);
    if (!(progress >= -EPSILON)) return undefined;
    return progress >= 1 - EPSILON ? 1 : Math.max(0, progress);
}
