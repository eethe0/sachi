import './effects.css';
import { lifetime, tags, type Child } from 'chu';

const { div, i } = tags;

/** `glow` lights a card up from its edges, `foil` shines over it. They can be combined. */
export type Effect = 'glow' | 'foil';

const LAYERS: Record<Effect, () => Child> = {
    glow: () => i(),
    foil: () => [i({ class: 'tint' }), i({ class: 'edge' }), i({ class: 'glare' })],
};

/** Shows exactly these effects on a card. Running ones are left alone, so they don't restart. */
export function setEffects(card: HTMLElement, effects: readonly Effect[]): void {
    for (const effect of Object.keys(LAYERS) as Effect[]) {
        const current = card.querySelector(`:scope > .fx-${effect}`);
        if (!effects.includes(effect)) current?.remove();
        else if (!current) card.append(div({
            class: `fx fx-${effect}`,
            ariaHidden: 'true',
            style: { '--start': `${-20 * Math.random()}s` },   // so that cards don't move in step
        }, LAYERS[effect]()));
    }
}

/** Stops a card's effects while it is off screen, for the current lifetime. */
export function pauseOffscreen(card: HTMLElement): void {
    const observer = new IntersectionObserver(entries => {
        card.classList.toggle('offscreen', !entries.at(-1)!.isIntersecting);
    });
    observer.observe(card);
    lifetime().defer(() => observer.disconnect());
}
