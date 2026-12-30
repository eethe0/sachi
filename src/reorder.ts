import { lifetime } from 'chu';

const TOUCH_HOLD_MS = 350;
const MOVE_TOLERANCE = 8;
const SCROLL_EDGE = 70;
const SCROLL_SPEED = 10;

/**
 * Lets the `selector` children of `container` be dragged into a new order: at
 * once with a mouse, after a short hold on touch, so that swiping still
 * scrolls. Presses inside `ignore` never start a drag. `onDrop` gets the
 * dragged element and its new index.
 *
 * `container` must be positioned, since offsets are read relative to it.
 */
export function reorderable(container: HTMLElement, { selector, ignore, onDrop }: {
    selector: string;
    ignore: string;
    onDrop: (item: HTMLElement, index: number) => void;
}): void {
    const { signal, defer } = lifetime();
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    const items = () => [...container.querySelectorAll<HTMLElement>(`:scope > ${selector}`)];

    let item: HTMLElement | null = null;   // pressed or dragged
    let pointerId = -1;
    let dragging = false;
    let holdTimer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    let startX = 0, startY = 0;   // where the press began, in the viewport
    let x = 0, y = 0;             // the pointer now, in the viewport
    let grabX = 0, grabY = 0;     // the pointer within the dragged item

    const pointerInContainer = () => {
        const box = container.getBoundingClientRect();
        return [x - box.left, y - box.top] as const;
    };

    /** Runs `change`, then slides the other items from where they were. */
    const animated = (change: () => void) => {
        const others = still.matches ? [] : items().filter(el => el !== item);
        const before = others.map(el => el.getBoundingClientRect());
        for (const el of others) for (const animation of el.getAnimations()) animation.cancel();
        change();
        others.forEach((el, i) => {
            const after = el.getBoundingClientRect();
            const dx = before[i]!.left - after.left;
            const dy = before[i]!.top - after.top;
            if (dx || dy) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 200, easing: 'ease-out' });
        });
    };

    /** Moves the item to the slot under the pointer, then puts it at the pointer. */
    const place = () => {
        if (!item) return;
        const dragged = item;
        const [px, py] = pointerInContainer();
        const all = items();
        const from = all.indexOf(dragged);
        const to = all.findIndex(el =>
            px >= el.offsetLeft && px < el.offsetLeft + el.offsetWidth &&
            py >= el.offsetTop && py < el.offsetTop + el.offsetHeight);

        // Move the others around the dragged element: re-inserting the element
        // itself could interrupt the touch that is dragging it.
        if (to > from) animated(() => dragged.before(...all.slice(from + 1, to + 1)));
        else if (to >= 0 && to < from) animated(() => dragged.after(...all.slice(to, from)));

        dragged.style.transform = `translate(${px - grabX - dragged.offsetLeft}px, ${py - grabY - dragged.offsetTop}px) scale(1.03)`;
    };

    const tick = () => {
        if (y < SCROLL_EDGE) scrollBy(0, -SCROLL_SPEED);
        else if (y > innerHeight - SCROLL_EDGE) scrollBy(0, SCROLL_SPEED);
        place();
        frame = requestAnimationFrame(tick);
    };

    const start = () => {
        if (!item) return;
        dragging = true;
        const [px, py] = pointerInContainer();
        grabX = px - (x - startX) - item.offsetLeft;
        grabY = py - (y - startY) - item.offsetTop;
        item.classList.add('dragging');
        navigator.vibrate?.(10);
        tick();
    };

    const end = () => {
        clearTimeout(holdTimer);
        cancelAnimationFrame(frame);
        const dropped = item;
        const wasDragging = dragging;
        item = null;
        dragging = false;
        if (!dropped || !wasDragging) return;

        const { transform } = dropped.style;
        dropped.style.transform = '';
        dropped.classList.remove('dragging');
        if (!still.matches) dropped.animate([{ transform }, { transform: 'none' }], { duration: 200, easing: 'ease-out' });

        // Letting go is not a click on whatever is under the pointer.
        const swallow = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
        window.addEventListener('click', swallow, { capture: true });
        setTimeout(() => window.removeEventListener('click', swallow, { capture: true }));

        onDrop(dropped, items().indexOf(dropped));
    };

    container.addEventListener('pointerdown', e => {
        if (item || e.button !== 0) return;
        const target = e.target as Element;
        const pressed = target.closest<HTMLElement>(selector);
        if (!pressed || target.closest(ignore)) return;
        item = pressed;
        pointerId = e.pointerId;
        x = startX = e.clientX;
        y = startY = e.clientY;
        if (e.pointerType !== 'mouse') holdTimer = setTimeout(start, TOUCH_HOLD_MS);
    }, { signal });

    window.addEventListener('pointermove', e => {
        if (!item || e.pointerId !== pointerId) return;
        x = e.clientX;
        y = e.clientY;
        if (dragging) return place();
        if (Math.hypot(x - startX, y - startY) < MOVE_TOLERANCE) return;
        if (e.pointerType === 'mouse') start();
        else end();   // a swipe, not a hold
    }, { signal });

    for (const type of ['pointerup', 'pointercancel'] as const) {
        window.addEventListener(type, e => { if (e.pointerId === pointerId) end(); }, { signal });
    }

    // Once dragging, the touch must neither scroll the page nor open a menu.
    container.addEventListener('touchmove', e => { if (dragging) e.preventDefault(); }, { signal, passive: false });
    container.addEventListener('contextmenu', e => { if (dragging) e.preventDefault(); }, { signal });
    defer(end);
}
