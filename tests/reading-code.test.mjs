import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
import {JSDOM} from 'jsdom';

const script = stripTypeScriptTypes(readFileSync(new URL('../src/scripts/reading.ts', import.meta.url), 'utf8'));
const expression = 'console.log(2 * 4 + 1 * 2 + 3 * 1);';
const sample = 'if ready:\n    run()';
const tick = () => new Promise(resolve => setImmediate(resolve));

function render(t, {denied = false, compact = true} = {}) {
  const dom = new JSDOM(`<article class="reading-prose">
    <pre data-language="javascript"><code>${expression}</code></pre>
    <pre data-language="python"><code><span>if</span> ready:\n    run()</code></pre>
    ${compact ? '<template data-code-tools><svg aria-hidden="true"></svg></template>' : ''}
  </article>`, {runScripts:'outside-only'});
  const w = dom.window;
  t.after(() => w.close());
  const copied = [];
  Object.defineProperty(w.navigator, 'clipboard', {value:{writeText:async text => {
    if (denied) throw Error('Denied');
    copied.push(text);
  }}});
  w.eval(script);
  const blocks = [...w.document.querySelectorAll('.reading-code')];
  return {w,blocks,copied};
}

test('single lines share a row with the copy icon and longer blocks identify their language', async t => {
  const {blocks:[single,multi],copied} = render(t);
  assert.ok(single.classList.contains('is-single'));
  assert.ok(single.querySelector('button svg[aria-hidden="true"]'));
  assert.equal(multi.querySelector('.code-language').textContent, 'python');
  for (const block of [single,multi]) {
    const button = block.querySelector('button');
    assert.match(button.getAttribute('aria-label'), /^Copy/);
    button.click();
    await tick();
    assert.equal(button.dataset.state, 'copied');
    assert.match(block.querySelector('[role=status]').textContent, /copied/i);
  }
  assert.deepEqual(copied,[expression,sample]);
});

test('a blocked clipboard selects only the snippet for manual copying', async t => {
  const {w,blocks:[,multi],copied} = render(t,{denied:true});
  multi.querySelector('button').click();
  await tick();
  assert.deepEqual(copied,[]);
  assert.equal(w.getSelection().toString(),sample);
  assert.match(multi.querySelector('[role=status]').textContent,/manually/);
});

test('other articles keep their existing text buttons', async t => {
  const {blocks:[first],copied} = render(t,{compact:false});
  const button = first.querySelector('button');
  assert.equal(button.textContent,'Copy');
  button.click();
  await tick();
  assert.equal(button.textContent,'Copied');
  assert.deepEqual(copied,[expression]);
});
