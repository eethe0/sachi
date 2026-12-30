import { tags } from 'chu';

const { div } = tags;

/** One bar per value, scaled to the highest. */
export function barChart(): [HTMLElement, (values: number[]) => void] {
    const chart = div({ class: 'chart', ariaHidden: 'true' });
    const set = (values: number[]) => {
        // Keep the bars when their number is the same, so that changes animate.
        if (chart.children.length !== values.length) chart.replaceChildren(...values.map(() => div()));
        const max = Math.max(...values) || 1;
        values.forEach((value, i) => {
            const bar = chart.children[i] as HTMLElement;
            bar.style.setProperty('--height', `${value / max * 100}%`);
            bar.classList.toggle('zero', value === 0);
        });
    };
    return [chart, set];
}
