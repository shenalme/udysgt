// Pre-renders the React page into dist/index.html so crawlers, link previews and
// no-JS visitors get the full content. The browser then hydrates it.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const ssr = resolve('dist-ssr/entry-server.js');
const { render } = await import(pathToFileURL(ssr).href);
const file = resolve('dist/index.html');
const html = readFileSync(file, 'utf8');
if (!html.includes('<!--APP-->')) throw new Error('prerender: <!--APP--> marker missing in dist/index.html');
writeFileSync(file, html.replace('<!--APP-->', render()));
rmSync('dist-ssr', { recursive: true, force: true });
console.log('prerender: dist/index.html written');
