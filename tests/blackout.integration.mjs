import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';

const slug = '2026-12-20-octopus-os-silent-earth';
const read = path => readFileSync('dist/'+path,'utf8');
const doc = new JSDOM(read('blog/'+slug+'/index.html')).window.document;

test('only the direct blackout draft and drafts list expose the story', () => {
  assert.match(doc.querySelector('meta[name=robots]').content,/noindex, nofollow/);
  assert.equal(doc.querySelector('h1').textContent,'I gave an AI 30 minutes to save the internet');
  assert(read('drafts/index.html').includes('/blog/'+slug+'/'));
  assert(!doc.querySelector('audio'));
  for (const path of ['index.html','tech/index.html','blog/index.html','rss.xml','sitemap-0.xml','llms.txt','search-index.json']) {
    assert(!read(path).includes(slug),path);
    assert(!read(path).includes(doc.querySelector('h1').textContent),path);
  }
});

test('the script-free replay, guide, file viewer and downloads match the evidence', () => {
  const ticks=[...doc.querySelectorAll('[data-tick]')];
  assert.equal(ticks.length,11);
  assert.equal(ticks.at(-1).dataset.tick,'18:30');
  assert.equal(ticks.at(-1).querySelectorAll('[data-down=true]').length,7);
  const sections=doc.querySelectorAll('#disks section');
  for(const [i,limit] of [2048,16384].entries()) {
    const {turns}=JSON.parse(read('blackout/'+limit+'.json'));
    for (const [index,turn] of turns.entries()) {
      const row=ticks[index].querySelectorAll('.gull-run')[i];
      assert(row.textContent.includes(turn.used.toLocaleString('en-US')+' bytes used'));
      assert.equal(row.querySelectorAll('li').length,turn.action.ops.length);
      assert.equal(ticks[index].querySelectorAll('[data-down=false]').length,
        new Set(turn.online.map(r=>r.address.split('/')[0])).size);
    }
    const files=turns.at(-1).files;
    assert.deepEqual(Object.fromEntries([...sections[i].querySelectorAll('pre')].map(pre=>[pre.getAttribute('aria-label'),pre.textContent])),files);
    for(const ext of ['zip','json']) {
      const href='/blackout/'+limit+'.'+ext;
      assert(sections[i].querySelector('a[href="'+href+'"]'));
      assert.deepEqual(readFileSync('dist'+href),readFileSync('public'+href));
    }
    if(!i) assert.equal(doc.querySelector('#last-guide').value,turns.at(-1).action.ops[1].text);
    else {
      const links = new JSDOM(files['index.html']).window.document.querySelectorAll('a');
      assert.equal(links.length,12);
      for(const a of links) assert(Object.hasOwn(files,a.getAttribute('href')));
      for(const script of new JSDOM(files['atlas-map.html']).window.document.scripts) {
        assert(Object.hasOwn(files,script.getAttribute('src')));
      }
    }
  }
});
