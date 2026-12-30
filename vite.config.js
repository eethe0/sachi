import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite';

/** Writes sw.js with the list of built files, and a version that changes whenever one of them does. */
function serviceWorker() {
    return {
        name: 'service-worker',
        apply: 'build',
        enforce: 'post',
        generateBundle(_, bundle) {
            const publicFiles = readdirSync('public');
            const built = Object.values(bundle).filter(file => file.fileName !== 'index.html');
            const source = readFileSync('src/sw.js', 'utf8');

            const hash = createHash('sha256').update(source).update(readFileSync('index.html'));
            for (const file of Object.values(bundle)) hash.update(file.fileName).update(file.code ?? file.source);
            for (const file of publicFiles) hash.update(file).update(readFileSync(`public/${file}`));

            const files = ['./', ...built.map(file => file.fileName), ...publicFiles];
            this.emitFile({
                type: 'asset',
                fileName: 'sw.js',
                source: `const VERSION = '${hash.digest('hex').slice(0, 10)}';\nconst FILES = ${JSON.stringify(files)};\n${source}`,
            });
        },
    };
}

export default defineConfig({
    base: './',   // works from any folder of a site
    plugins: [serviceWorker()],
});
