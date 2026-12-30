import { lifetime } from 'chu';
import type { Store } from './store';
import type { Tracker } from './tracker';

/** Calls fn now and on every change of the store, for the current lifetime. */
export function watchAll(store: Store, fn: (trackers: readonly Tracker[]) => void): void {
    const run = () => fn(store.list());
    run();
    lifetime().defer(store.subscribe(run));
}

/** Calls fn with the tracker now and on every change, while it exists. */
export function watch(store: Store, id: number, fn: (tracker: Tracker) => void): void {
    watchAll(store, () => {
        const tracker = store.get(id);
        if (tracker) fn(tracker);
    });
}
