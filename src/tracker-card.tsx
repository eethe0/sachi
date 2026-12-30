import { slot, tags } from 'chu';
import { averagePerDay, displayAfter, displayOf, showAverage } from './average';
import { barChart } from './chart';
import { paint } from './colors';
import { pauseOffscreen, setEffects } from './effects';
import { barTotals, spanBeside, spanOf } from './span';
import type { Store } from './store';
import { targetProgress } from './target';
import { dailyTotals, daysSinceLast, type Tracker } from './tracker';
import { TrackerEditor } from './tracker-editor';
import { watch } from './watch';

const { button, li, p, span } = tags;

const format = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });
const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

/** Shows a tracker, or its editor. Unnamed trackers start in the editor. */
export function TrackerCard({ store, tracker }: { store: Store; tracker: Tracker }) {
    const { created: id } = tracker;
    const [content, setContent] = slot();
    const card = li({ class: 'card' }, content);
    card.dataset.id = String(id);

    const view = () => {
        card.classList.remove('editing');
        setContent(() => <TrackerView store={store} id={id} onEdit={edit} />);
    };
    const edit = () => {
        card.classList.add('editing');
        setContent(() => <TrackerEditor store={store} tracker={store.get(id)!} onClose={view} />);
    };
    if (tracker.name) view();
    else edit();

    pauseOffscreen(card);
    watch(store, id, t => {
        paint(card, t.color);
        const progress = targetProgress(t, Date.now());
        setEffects(card, progress === undefined ? [] : progress < 1 ? ['foil'] : ['foil', 'glow']);
        card.style.setProperty('--progress', String(progress ?? 0));
    });
    return card;
}

function TrackerView({ store, id, onEdit }: { store: Store; id: number; onEdit: () => void }) {
    const name = button({ onclick: onEdit });
    const status = p();
    const before = span();
    const number = span({ class: 'number' });
    const after = span();
    const average = button({
        class: 'average',
        title: 'Show the average differently',
        onclick: () => store.edit(id, { show: displayAfter(displayOf(store.get(id)!)) }),
    }, before, number, after);
    const [chart, setChart] = barChart();
    const spanLabel = span();
    // The graph's left half goes further back in time, its right half closer to today.
    const spanButton = (label: string, step: number) => button({
        ariaLabel: label,
        onclick: () => {
            const next = spanBeside(store.get(id)!, step);
            if (next) store.edit(id, { span: next });
        },
    });
    const undo = button({ class: 'undo', onclick: () => store.undo(id) }, 'undo');
    // Daily trackers toggle today's entry; the others add one per tap.
    const main = button({
        onclick: () => main.ariaPressed === 'true' ? store.undo(id) : store.log(id),
    });

    watch(store, id, t => {
        const now = Date.now();
        const { label, days } = spanOf(t, now);
        const today = dailyTotals(t, 1, now)[0]!;
        const since = daysSinceLast(t, now);
        const doneToday = since === 0;

        name.textContent = t.name;
        name.title = `Edit ${t.name}`;   // long names are cut off
        status.textContent = since === undefined ? 'no entries yet'
            : doneToday && !t.daily ? `+${format(today)} today`
            : `last: ${relative.format(-since, 'day')}`;
        const display = displayOf(t);
        const shown = showAverage(averagePerDay(t, display, days, now), display);
        before.textContent = shown.before ?? '';
        before.hidden = !shown.before;
        number.textContent = shown.number;
        number.classList.toggle('long', shown.number.length > 4);
        after.textContent = shown.after;
        spanLabel.textContent = label;
        setChart(barTotals(t, days, now));

        main.className = t.daily ? 'round tick' : 'round';
        main.textContent = t.daily ? '✓' : '+';
        main.ariaLabel = t.daily ? `${t.name}: done today` : `Add one to ${t.name}`;
        main.ariaPressed = t.daily ? String(doneToday) : null;
        undo.hidden = t.daily || !doneToday;
    });

    return (
        <>
            <header>
                <h2>{name}</h2>
                {status}
            </header>
            <div class="graph">
                {chart}
                <div class="axis">{spanLabel}<span>today</span></div>
                <div class="spans">{spanButton('Show a longer period', 1)}{spanButton('Show a shorter period', -1)}</div>
            </div>
            <footer>
                {average}
                <div class="controls">{undo}{main}</div>
            </footer>
        </>
    );
}
