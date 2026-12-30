import { list, tags } from 'chu';
import { reorderable } from './reorder';
import type { Store } from './store';
import type { Tracker } from './tracker';
import { TrackerCard } from './tracker-card';
import { watchAll } from './watch';

const { ul } = tags;

/** Every tracker as a card, to log, edit, create and reorder. */
export function CardsView({ store }: { store: Store }) {
    const [cards, setCards] = list((t: Tracker) => t.created, t => <TrackerCard store={store} tracker={t} />);
    watchAll(store, setCards);

    const grid = ul({ class: 'cards' },
        cards,
        <li class="add"><button aria-label="New tracker" onclick={store.create}>+</button></li>,
    );
    reorderable(grid, {
        selector: '.card',
        ignore: '.editing, .controls',
        onDrop: (card, index) => store.move(Number(card.dataset.id), index),
    });
    return grid;
}
