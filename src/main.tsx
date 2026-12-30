import '@fontsource-variable/gabarito';
import './style.css';
import { detached, slot, tags, type Child } from 'chu';
import { CardsView } from './cards-view';
import { createStore, type Store } from './store';
import { TableView } from './table-view';

const { button } = tags;

const VIEW_KEY = 'sachi.view';
const VIEWS: Record<string, (props: { store: Store }) => Child> = { Cards: CardsView, Table: TableView };

function App({ store }: { store: Store }) {
    const [content, setContent] = slot();
    const tabs = Object.keys(VIEWS).map(name => button({ role: 'tab', onclick: () => show(name) }, name));

    const show = (name: string) => {
        const View = VIEWS[name]!;
        for (const tab of tabs) tab.ariaSelected = String(tab.textContent === name);
        setContent(() => <View store={store} />);
        scrollTo(0, 0);
        localStorage.setItem(VIEW_KEY, name);
    };
    const saved = localStorage.getItem(VIEW_KEY) ?? '';
    show(saved in VIEWS ? saved : 'Cards');

    return <>{content}<nav class="tabs" role="tablist">{tabs}</nav></>;
}

const [app] = detached(App)({ store: createStore() });
document.getElementById('app')!.append(app);

// Only the built app works offline: in development, a cache would hide changes.
if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
// Data only lives here: ask the browser not to clear it when space runs low.
navigator.storage?.persist?.();
