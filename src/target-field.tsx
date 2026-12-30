import { slot, tags } from 'chu';
import { displayAfter, displayOf, UNITS } from './average';
import type { Store } from './store';
import type { Target, Tracker } from './tracker';

const { button, input, span } = tags;

/** Keeps the focus where it is, so tapping a button doesn't close the keyboard. */
const keepFocus = (e: Event) => e.preventDefault();

/** "+ target", or the target as "start → goal", with a unit that changes when tapped. Clearing a number removes it. */
export function TargetField({ store, tracker }: { store: Store; tracker: Tracker }) {
    const { created: id } = tracker;

    const phrase = (target: Partial<Target> & Pick<Target, 'unit'>) => {
        let { unit } = target;
        const numberInput = (label: string, value: number | undefined) => input({
            type: 'number', min: '0', step: 'any', inputMode: 'decimal', ariaLabel: label, title: label,
            value: value === undefined ? '' : String(value),
            oninput: () => update(),
        });
        const from = numberInput('Foil from', target.from);
        const to = numberInput('Glow at', target.to);
        from.enterKeyHint = 'next';
        to.enterKeyHint = 'done';
        from.addEventListener('keydown', e => {
            if (e.key !== 'Enter') return;
            e.stopPropagation();   // it would finish editing
            to.focus();
        });
        const before = span();
        const after = button({ class: 'chip', title: 'Change the unit', onmousedown: keepFocus, onclick: () => { unit = displayAfter(unit); update(); } });

        const show = () => {
            before.textContent = UNITS[unit].before ?? '';
            before.hidden = !UNITS[unit].before;
            after.textContent = UNITS[unit].after;
        };
        const update = () => {
            show();
            const values = { from: from.valueAsNumber, to: to.valueAsNumber };
            // "Once every 0 days" means nothing.
            const valid = Object.values(values).every(v => v >= 0 && !(unit === 'gap' && v === 0));
            store.edit(id, { target: valid ? { ...values, unit } : undefined });
        };
        show();
        return { field: <div class="target">{before}{from}→{to}{after}</div>, from };
    };

    const add = () => {
        const { field, from } = phrase({ unit: displayOf(store.get(id)!) });
        setContent(() => field);
        from.focus({ preventScroll: true });
    };
    const [content, setContent] = slot(() => tracker.target
        ? phrase(tracker.target).field
        : <button class="chip" onclick={add}>+ target</button>);
    return content;
}
