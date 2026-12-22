// Run after `npm run build` (or use `npm run test:build`).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { lifeThemes } from '../src/lib/life-themes.ts';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = slug => new JSDOM(read(`dist/blog/${slug}/index.html`)).window.document;
const entries = readdirSync(new URL('../src/content/blog/', import.meta.url))
  .filter(file => /\.mdx?$/.test(file))
  .map(file => ({
    slug: file.replace(/\.mdx?$/, ''),
    frontmatter: read(`src/content/blog/${file}`).match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] || '',
  }))
  .filter(entry => /^category:\s*["']?life["']?\s*$/m.test(entry.frontmatter));
const isDraft = entry => /^draft:\s*true\s*$/m.test(entry.frontmatter);

test('every published Life story has its own explicit direction and complete reading shell', () => {
  const stories = entries.filter(entry => !isDraft(entry) && !/^lifeLayout:\s*["']?albums["']?\s*$/m.test(entry.frontmatter));
  assert(stories.length > 0);
  for (const { slug } of stories) {
    assert(Object.hasOwn(lifeThemes, slug), `${slug} needs an authored theme`);
    const document = page(slug);
    assert.equal(document.body.dataset.storyTheme, lifeThemes[slug].id, slug);
    assert.notEqual(document.body.dataset.storyTheme, 'life-notebook', slug);
    assert.equal(document.querySelectorAll('h1').length, 1, slug);
    assert(document.querySelector('main .story-prose')?.textContent.trim(), slug);
    assert(document.querySelector('a[href="#main-content"]'), `${slug} needs a working skip link`);
    assert(document.querySelector('#main-content'), slug);
  }
});

test('Japanese stories declare their language and link to their English counterpart', () => {
  for (const slug of ['2026-05-11-grand-sumo-tokyo', '2026-05-20-hanshin-tigers-baseball']) {
    const english = page(slug);
    const japanese = page(`${slug}-ja`);
    assert.equal(english.documentElement.lang, 'en');
    assert.equal(japanese.documentElement.lang, 'ja');
    assert.equal(japanese.body.dataset.storyTheme, english.body.dataset.storyTheme);
    assert.equal(japanese.querySelector('.story-languages a[lang="en"]').getAttribute('href'), `/blog/${slug}/`);
    assert.equal(english.querySelector('.story-languages a[lang="ja"]').getAttribute('href'), `/blog/${slug}-ja/`);
    assert.equal(japanese.querySelector('.story-languages [aria-current="page"]').lang, 'ja');
    assert.equal(english.querySelector('.story-languages [aria-current="page"]').lang, 'en');
  }
});

test('album poster precedes nine accessible ordered records with covers, years and Spotify links', () => {
  const document = page('2026-10-04-my-nine-albums');
  assert.equal(document.querySelectorAll('h1').length, 1);
  const poster = document.querySelector('.album-poster img');
  assert(poster);
  assert.match(poster.src, /\/2026-10-04-my-nine-albums\/my9albums\.jpg$/);
  assert(poster.alt.trim());
  assert.equal(poster.getAttribute('fetchpriority'), 'high');
  const list = document.querySelector('ol.album-tracklist[role="list"]');
  assert(list, 'The ordered album list must retain its accessibility semantics');
  assert(poster.compareDocumentPosition(list) & document.defaultView.Node.DOCUMENT_POSITION_FOLLOWING);
  const records = [...list.children];
  assert.equal(records.length, 9);
  const destinations = new Set();
  for (const record of records) {
    assert.equal(record.tagName, 'LI');
    const title = record.querySelector('h3');
    assert.match(title.textContent, /\((?:19|20)\d{2}\)/);
    const destination = title.querySelector('a').getAttribute('href');
    assert.match(destination, /^https:\/\/open\.spotify\.com\/album\/[A-Za-z0-9]+$/);
    destinations.add(destination);
    const cover = record.querySelector('.album-cover');
    assert.equal(cover.getAttribute('href'), destination);
    assert(cover.querySelector('img')?.alt.trim());
    assert.equal(record.querySelector('.album-spotify').getAttribute('href'), destination);
  }
  assert.equal(destinations.size, 9);
  assert(document.querySelector('.album-headphones svg'), 'Keep the headphone illustration');
});

test('the Japanese learning story retains code, a keyboard-accessible table, and Japanese text', () => {
  const document = page('2026-02-22-japanese-tutor-claude-code');
  const prose = document.querySelector('.story-prose');
  assert(prose.querySelectorAll('pre code').length > 0);
  assert.match(prose.textContent, /ありがとう/);
  const table = prose.querySelector('table');
  assert(table);
  assert.equal(table.parentElement.getAttribute('tabindex'), '0');
  assert(table.parentElement.classList.contains('table-scroll'));
  assert.equal(table.querySelectorAll('tbody tr').length, 5);
  assert.match(table.textContent, /Basic Conversation/);
});

test('draft Life posts have noindex previews and are absent from discovery', () => {
  for (const { slug } of entries.filter(isDraft)) {
    const preview = new JSDOM(read(`dist/blog/${slug}/index.html`)).window.document;
    assert.match(preview.querySelector('meta[name="robots"]').content, /noindex/, slug);
    for (const path of ['index.html', 'life/index.html', 'rss.xml', 'llms.txt', 'sitemap-0.xml']) {
      assert(!read(`dist/${path}`).includes(`/blog/${slug}`), `${slug} leaked into ${path}`);
    }
  }
});

test('the garden journal keeps its opening and all 36 photographs accessible in reading order', () => {
  const slug = '2022-11-11-gardening-year-1';
  const document = page(slug);
  assert.equal(document.querySelector('h1').textContent.trim(), 'Gardening: Year 1');
  assert(document.querySelector('.story-image img').alt.trim());
  const photos = [...document.querySelectorAll('.story-prose img')];
  const sources = [...read(`src/content/blog/${slug}.md`).matchAll(/!\[.*?\]\((.*?)\)/g)];
  assert.equal(photos.length, 36);
  assert.deepEqual(photos.map(photo => photo.src), sources.map(match => match[1]));
  for (const photo of photos) {
    assert(photo.alt.trim(), photo.src);
    assert.equal(photo.getAttribute('loading'), 'lazy');
    assert(photo.width && photo.height, photo.src);
    assert(photo.srcset.endsWith('/album/' + photo.src.split('/').pop().replace('.jpeg', '.webp')));
  }
});

test('Valledolmo pairs the illustrated cover with the original street view and the full photo diary', () => {
  const slug = '2023-10-10-valledolmo';
  const document = page(slug);
  const source = read(`src/content/blog/${slug}.md`);
  assert.equal(document.querySelector('h1').textContent.replace(/\s+/g, ' ').trim(), 'My visit to Valledolmo, Sicily');
  assert(document.querySelector('dialog[aria-label="Valledolmo photo viewer"]'));
  const poster = document.querySelector('.valledolmo-poster picture');
  assert(poster?.querySelector('source[media]'));
  assert.equal(poster.querySelector('img').alt, '');
  const photos = [...document.querySelectorAll('.story-image img, .story-prose img')];
  assert.deepEqual(photos.map(photo => photo.src), [...source.matchAll(/https:\/\/lh3\.googleusercontent\.com\/[^")]+/g)].map(match => match[0]));
  assert.equal(new Set(photos.map(photo => photo.src)).size, 18);
  // Scrolling and opening the viewer must work without the legacy image host.
  for (const photo of photos) {
    const id = new URL(photo.src).pathname.split('/').pop().slice(0, 16);
    const asset = `https://sdld3v8bpzf3snqo.public.blob.vercel-storage.com/blog/${slug}/album/${id}`;
    assert.equal(photo.srcset, asset + '-inline.webp');
    assert.equal(photo.dataset.fullSrc, asset + '-full.webp');
    assert(photo.alt.trim() && photo.width && photo.height, photo.src);
    assert.equal(photo.getAttribute('loading'), 'lazy');
  }
  assert(document.querySelector('.story-prose a[href^="https://photos.app.goo.gl/"]'));
  assert(!page('2026-06-08-japan-top-10-favorites').querySelector('.valledolmo-poster'));
});
