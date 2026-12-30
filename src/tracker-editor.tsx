import { lifetime, tags } from 'chu';
import { paint, PICKER } from './colors';
import { holdButton } from './hold-button';
import type { Store } from './store';
import { TargetField } from './target-field';
import type { Tracker } from './tracker';

const { button, div, input } = tags;

/** A card's content while it is edited. Changes are saved as they are made. */
export function TrackerEditor({ store, tracker, onClose }: { store: Store; tracker: Tracker; onClose: () => void }) {
    const { created: id } = tracker;

    const name = input({
        class: 'name',
        value: tracker.name,
        placeholder: 'Name',
        ariaLabel: 'Name',
        enterKeyHint: 'done',
        autocomplete: 'off',
        // Clearing the name keeps the last one.
        oninput: () => { if (name.value.trim()) store.edit(id, { name: name.value.trim() }); },
    });
    const daily = input({ type: 'checkbox', checked: tracker.daily, onchange: () => store.edit(id, { daily: daily.checked }) });

    const swatches = PICKER.map((color, i) => {
        const swatch = button({
            ariaLabel: `Colour ${i + 1}`,
            ariaPressed: String(color === tracker.color),
            onclick: () => {
                store.edit(id, { color });
                for (const s of swatches) s.ariaPressed = String(s === swatch);
            },
        });
        paint(swatch, color);
        return swatch;
    });

    const close = () => {
        // A new tracker that was never named is discarded.
        if (store.get(id)?.name) onClose();
        else store.remove(id);
    };

    const editor = div({
        class: 'editor',
        onkeydown: e => {
            const typing = e.target instanceof HTMLInputElement && e.target !== daily;
            if (e.key === 'Escape' || (e.key === 'Enter' && typing && !e.isComposing)) close();
        },
    },
        name,
        <div class="swatches">{swatches}</div>,
        <div class="options">
            <label class="daily">{daily} Once a day</label>
            <TargetField store={store} tracker={tracker} />
        </div>,
        <footer>
            {holdButton('Hold to delete', () => store.remove(id))}
            <button class="done" onclick={close}>Done</button>
        </footer>,
    );

    // pointerup rather than pointerdown: scrolling the page doesn't close the editor.
    document.addEventListener('pointerup', e => {
        if (!editor.parentElement?.contains(e.target as Node)) close();
    }, { signal: lifetime().signal });

    // Focus once the editor is in the page.
    queueMicrotask(() => {
        name.focus({ preventScroll: true });
        // On touch screens the keyboard covers the bottom half: go to the top.
        const touch = matchMedia('(pointer: coarse)').matches;
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        // The browser's own scroll copes with the keyboard opening and closing meanwhile.
        editor.parentElement?.scrollIntoView({
            block: touch ? 'start' : 'nearest',
            behavior: still ? 'auto' : 'smooth',
        });
    });
    return editor;
}
