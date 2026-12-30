import { lifetime, tags } from 'chu';

const { button } = tags;
const HOLD_MS = 1000;

/** A button that must be held down, by pointer or keyboard, to act. Letting go early cancels. */
export function holdButton(label: string, action: () => void): HTMLButtonElement {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const cancel = () => {
        clearTimeout(timer);
        el.classList.remove('holding');
    };
    const start = () => {
        cancel();
        el.classList.add('holding');
        timer = setTimeout(() => { cancel(); action(); }, HOLD_MS);
    };
    const isPress = (e: KeyboardEvent) => e.key === 'Enter' || e.key === ' ';

    const el = button({
        type: 'button',
        class: 'hold',
        style: { '--hold': `${HOLD_MS}ms` },
        onpointerdown: e => { if (e.button === 0) start(); },
        onpointerup: cancel,
        onpointerleave: cancel,
        onpointercancel: cancel,
        onkeydown: e => { if (isPress(e) && !e.repeat) start(); },
        onkeyup: cancel,
        onblur: cancel,
        oncontextmenu: e => e.preventDefault(),   // long press on touch screens
    }, label);
    lifetime().defer(cancel);
    return el;
}
