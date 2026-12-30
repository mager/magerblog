import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const slug = '2026-12-30-how-gpus-work';
const read = path => readFileSync('dist/' + path, 'utf8');
const doc = new JSDOM(read('blog/' + slug + '/index.html')).window.document;

test('the array maps directly to a three-by-two image before the shader demo', async () => {
  const figure = doc.querySelector('[data-pixel-grid]');
  assert.ok(figure);
  const {multiply} = await import('../public/examples/six-pixels.js');
  const expected = [...multiply(2)];
  const example = doc.querySelector('pre[data-language="javascript"]');
  assert.ok(example.compareDocumentPosition(figure) & doc.defaultView.Node.DOCUMENT_POSITION_FOLLOWING);
  assert.ok(figure.compareDocumentPosition(doc.querySelector('[data-six-pixels]')) & doc.defaultView.Node.DOCUMENT_POSITION_FOLLOWING);
  assert.deepEqual(example.textContent.split('\n').slice(1,3).flatMap(row => row.match(/\d+/g).map(Number)), expected);
  const canvas = figure.querySelector('canvas');
  assert.deepEqual([canvas.width, canvas.height], [3, 2]);
  const cells = [...figure.querySelectorAll('[data-pixel]')];
  assert.deepEqual(cells.map(cell => Number(cell.textContent)), expected);
  assert.equal(cells[1].getAttribute('aria-pressed'), 'true');
  assert.equal(figure.querySelector('[data-address]').textContent, 'grid[0][1]');
  assert.equal(figure.querySelector('[data-rgb]').textContent, 'rgb(13, 0, 0)');
  assert.ok(figure.querySelector('[data-gain-control]').hidden);
});

test('the GPU draft presents equations as text and only gives source code a copy control', () => {
  assert.ok(doc.querySelector('template[data-code-tools]'));
  const equations = [...doc.querySelectorAll('.reading-prose [role="math"]')];
  assert.deepEqual(equations.map(node => node.textContent), [
    '(2 × 4) + (1 × 2) + (3 × 1) = 13',
    '32,768 × (128 + 128) × 2 = 16,777,216 bytes',
  ]);
  for (const equation of equations) assert.ok(!equation.closest('pre'));
  for (const block of doc.querySelectorAll('.reading-prose pre')) {
    assert.match(block.dataset.language, /^(javascript|python|glsl)$/);
  }
});

test('the six-pixel figure explains the default calculation without JavaScript', () => {
  const figure = doc.querySelector('[data-six-pixels]');
  assert.ok(figure);
  assert.equal(figure.querySelector('[data-controls]').hidden, true);
  assert.deepEqual(Array.from(figure.querySelectorAll('[data-cell]'), node => Number(node.textContent)), [5,13,8,4,8,1]);
  assert.equal(figure.querySelector('[data-total]').textContent, '13');
  assert.match(figure.querySelector('figcaption').textContent, /middle/i);
});

test('the JavaScript path recomputes both rows for every selectable weight', async () => {
  const {multiply} = await import('../public/examples/six-pixels.js');
  for (let w = 0; w <= 4; w++) {
    assert.deepEqual([...multiply(w)], [2*w+1, 4*w+5, w+6, 4, 8, 1]);
  }
});

test('the magnified red pixels show the same six values as the output grid', () => {
  const figure = doc.querySelector('[data-six-pixels]');
  const values = Array.from(figure.querySelectorAll('[data-cell]'), node => Number(node.textContent));
  const pixels = Array.from(figure.querySelectorAll('[data-red-pixel]'));
  assert.equal(pixels.length, 6);
  assert.deepEqual(pixels.map(pixel => pixel.style.backgroundColor), values.map(v => `rgb(${12 * v}, 0, 0)`));
  assert.match(figure.textContent, /12×/);
});

test('the GPU article includes its figures and runnable examples in the build', () => {
  for (const path of ['examples/six-pixels.js','examples/gpu-attention.py']) assert.ok(read(path).length);
  for (const image of doc.querySelectorAll('.reading-prose figure img')) {
    assert.ok(image.alt);
    assert.ok(read(image.getAttribute('src').slice(1)).includes('<svg'));
  }
  assert.ok(doc.querySelector('img[src$="gpu-neurons.svg"]'));
  assert.ok(doc.querySelector('img[src$="gpu-warp.svg"]'));
  assert.ok(doc.querySelector('img[src$="gpu-causal.svg"]'));
  for (const link of doc.querySelectorAll('.reading-prose a[href^="#"], .reading-contents a')) {
    assert.ok(doc.getElementById(link.hash.slice(1)), link.hash);
  }
});
