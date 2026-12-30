import { nextColor } from './colors';
import { daysSinceLast, type Target, type Tracker } from './tracker';

const KEY = 'sachi.habits';

/** Earlier versions saved a period in days, in `every` or `rule.every`. Only "every day" still exists. */
type Saved = Omit<Tracker, 'target'> & { every?: number; rule?: { every?: number }; target?: Target | SavedTarget };

/** Targets used to be a single number, with 10% before it counting as close. */
interface SavedTarget { compare: 'min' | 'max' | 'equal'; value: number; unit: Target['unit'] }

function upgradeTarget(target: Target | SavedTarget | undefined): Target | undefined {
    if (!target || !('compare' in target)) return target;
    const { compare, value, unit } = target;
    const share = compare === 'min' ? 0.9 : compare === 'max' ? 1.1 : 1;
    // Less often means more days in between.
    const from = unit === 'gap' ? value / share : value * share;
    return { from: +from.toFixed(2), to: value, unit };
}

const load = (): Tracker[] =>
    (JSON.parse(localStorage.getItem(KEY) ?? '[]') as Saved[]).map(({ rule, every, target, ...tracker }) =>
        ({ ...tracker, target: upgradeTarget(target), daily: tracker.daily ?? (every ?? rule?.every) === 1 }))
        .filter(tracker => tracker.name);   // left unnamed when the page was closed

export function createStore() {
    let trackers = load();
    const listeners = new Set<() => void>();
    const notify = () => { for (const fn of [...listeners]) fn(); };
    const set = (next: Tracker[]) => {
        localStorage.setItem(KEY, JSON.stringify(next));
        trackers = next;
        notify();
    };
    const update = (id: number, fn: (tracker: Tracker) => Tracker) =>
        set(trackers.map(t => t.created === id ? fn(t) : t));

    // Another tab changed the data.
    window.addEventListener('storage', () => { trackers = load(); notify(); });
    // What is shown depends on the day, not only on the data.
    setInterval(notify, 60_000);
    document.addEventListener('visibilitychange', notify);

    return {
        list: () => trackers,
        get: (id: number) => trackers.find(t => t.created === id),
        /** Adds an unnamed tracker, to be filled in place. */
        create() {
            const color = nextColor(trackers.map(t => t.color));
            set([...trackers, { created: Date.now(), name: '', color, daily: false, logs: [] }]);
        },
        edit: (id: number, changes: Partial<Pick<Tracker, 'name' | 'color' | 'daily' | 'show' | 'span' | 'target'>>) =>
            update(id, t => ({ ...t, ...changes })),
        move(id: number, index: number) {
            const moved = trackers.find(t => t.created === id);
            if (moved) set(trackers.filter(t => t !== moved).toSpliced(index, 0, moved));
        },
        remove: (id: number) => set(trackers.filter(t => t.created !== id)),
        log: (id: number) =>
            update(id, t => ({ ...t, logs: [...t.logs, { at: Date.now(), amount: 1 }] })),
        /** Removes the latest entry, if it is from today. */
        undo: (id: number) =>
            update(id, t => daysSinceLast(t, Date.now()) === 0 ? { ...t, logs: t.logs.slice(0, -1) } : t),
        subscribe(fn: () => void) {
            listeners.add(fn);
            return () => { listeners.delete(fn); };
        },
    };
}

export type Store = ReturnType<typeof createStore>;
