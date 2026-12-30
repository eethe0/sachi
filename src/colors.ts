const DARK_INK = '#1c1c1c';
const LIGHT_INK = '#ffffff';
/** Greys have no colour to glow with. */
const GOLD = '#ffc247';

/** Card colours. Trackers save an index into this list, so only ever append to it. */
const COLORS: readonly (readonly [card: string, ink: string, glow?: string])[] = [
    ['#ffcf4a', DARK_INK],   // 0 yellow
    ['#8fc7ff', DARK_INK],   // 1 blue
    ['#ff9d85', DARK_INK],   // 2 coral
    ['#7edcae', DARK_INK],   // 3 green
    ['#c9adff', DARK_INK],   // 4 violet
    ['#ffa3cf', DARK_INK],   // 5 pink
    ['#bfe063', DARK_INK],   // 6 lime
    ['#72dbe0', DARK_INK],   // 7 teal
    ['#ffb866', DARK_INK],   // 8 orange
    ['#c9c9c6', DARK_INK, GOLD],   // 9 grey
    ['#ffffff', DARK_INK, GOLD],   // 10 white
    ['#ffd3c9', DARK_INK],   // 11 pale coral
    ['#ffe0bd', DARK_INK],   // 12 pale orange
    ['#fff0ab', DARK_INK],   // 13 pale yellow
    ['#e6dbff', DARK_INK],   // 14 pale violet
    ['#ffd9ea', DARK_INK],   // 15 pale pink
    ['#3a3a3a', LIGHT_INK, GOLD],  // 16 charcoal
    ['#b3382c', LIGHT_INK],  // 17 deep red
    ['#a85410', LIGHT_INK],  // 18 deep orange
    ['#806200', LIGHT_INK],  // 19 deep yellow
    ['#1f7549', LIGHT_INK],  // 20 deep green
    ['#2459b8', LIGHT_INK],  // 21 deep blue
    ['#6a3fc0', LIGHT_INK],  // 22 deep violet
    ['#ab2a75', LIGHT_INK],  // 23 deep pink
];

/** The order colours are offered in: rows of 8 from light to dark. */
export const PICKER = [
    10, 11, 12, 13, 6, 7, 14, 15,
    9, 2, 8, 0, 3, 1, 4, 5,
    16, 17, 18, 19, 20, 21, 22, 23,
];

/** The first unused colour; once all are used, cycles through them. */
export function nextColor(used: number[]): number {
    const free = COLORS.findIndex((_, i) => !used.includes(i));
    return free >= 0 ? free : used.length % COLORS.length;
}

export function paint(el: HTMLElement, color: number): void {
    const [card, ink, glow = card] = COLORS[color] ?? COLORS[0]!;
    el.style.setProperty('--card', card);
    el.style.setProperty('--ink', ink);
    el.style.setProperty('--glow', glow);
}
