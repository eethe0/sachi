import { list, tags } from 'chu';
import { paint } from './colors';
import type { Store } from './store';
import { dailyTotals, dayOf, type Tracker } from './tracker';
import { watch, watchAll } from './watch';

const { button, div, li, p, span } = tags;

const DAYS = 7;
const weekday = new Intl.DateTimeFormat('en', { weekday: 'narrow', timeZone: 'UTC' });
const amount = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });

/** Every tracker as a row, with its last days as cells. Today's cell logs. */
export function TableView({ store }: { store: Store }) {
    const heads = Array.from({ length: DAYS }, () => span());
    const [rows, setRows] = list((t: Tracker) => t.created, t => <Row store={store} id={t.created} />);
    const table = div({ class: 'table' },
        <div class="row head"><span></span>{heads}</div>,
        <ul>{rows}</ul>,
    );
    const empty = p({ class: 'empty' }, 'Nothing tracked yet.');

    watchAll(store, trackers => {
        setRows(trackers);
        table.hidden = !trackers.length;
        empty.hidden = !table.hidden;
        const today = dayOf(Date.now());
        heads.forEach((head, i) => { head.textContent = weekday.format((today - DAYS + 1 + i) * 86_400_000); });
    });
    return <>{table}{empty}</>;
}

function Row({ store, id }: { store: Store; id: number }) {
    const name = span({ class: 'row-name' });
    const past = Array.from({ length: DAYS - 1 }, () => span({ class: 'cell' }));
    // Daily trackers toggle today's entry; the others add one per tap.
    const today = button({
        class: 'cell today',
        onclick: () => today.ariaPressed === 'true' ? store.undo(id) : store.log(id),
    });
    const row = li({ class: 'row' }, name, past, today);

    watch(store, id, t => {
        const now = Date.now();
        const created = dayOf(now) - dayOf(t.created);   // days ago
        paint(row, t.color);
        name.textContent = name.title = t.name;
        const totals = dailyTotals(t, DAYS, now);
        [...past, today].forEach((cell, i) => {
            const total = totals[i]!;
            cell.classList.toggle('done', total > 0);
            cell.classList.toggle('before', !total && DAYS - 1 - i > created);
            cell.textContent = t.daily ? '' : total ? amount.format(total) : '';
        });
        const done = totals.at(-1)! > 0;
        if (t.daily || !done) today.textContent = t.daily ? '✓' : '+';
        today.ariaPressed = t.daily ? String(done) : null;
        today.ariaLabel = t.daily ? `${t.name}: done today` : `Add one to ${t.name}, ${totals.at(-1)} today`;
    });
    return row;
}
