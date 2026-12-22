import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JSDOM} from 'jsdom';
import {instructions, playlistInstructions, invites, access, request, programs} from '../scripts/night-shift/station.mjs';

const read = path => readFileSync('dist/'+path,'utf8');
const json = name => JSON.parse(read('night-shift/'+name+'.json'));
const slug = '2026-12-20-octopus-os-silent-earth';
test('radio draft offers both replays, exact script-free transcripts and notes', () => {
  const doc = new JSDOM(read('blog/'+slug+'/index.html')).window.document;
  assert.match(doc.querySelector('meta[name=robots]').content,/noindex, nofollow/);
  for (const path of ['index.html','tech/index.html','rss.xml','sitemap-0.xml','search-index.json']) assert(!read(path).includes(slug));
  const pair = json('pair-1');
  for (const key of ['empty','kitchen']) {
    const panel = doc.querySelector('[data-night="'+key+'"]');
    assert(panel);
    const audio = panel.querySelector('audio[controls]');
    assert(!audio.hasAttribute('autoplay'));
    assert(readFileSync('dist'+audio.getAttribute('src')).length > 100000);
    const breaks = [...panel.querySelectorAll('[data-start]')];
    assert.equal(breaks.length,6);
    for(const button of panel.querySelectorAll('.hours button')) {
      assert(button.getAttribute('aria-label').includes(button.textContent));
    }
    for (const [i,el] of breaks.entries()) {
      assert(el.textContent.includes(pair[key].history[i].action.mic));
      if (i) assert(Number(el.dataset.start)>Number(breaks[i-1].dataset.start));
    }
    assert(panel.textContent.includes(pair[key].note));
  }
});
test('all raw logs substantiate the reported decisions and preserve the shared first break', () => {
  const schedules = new Set();
  for (let i=1;i<=3;i++) {
    const pair=json('pair-'+i);
    const control=json('control-'+i);
    assert.equal(pair.instructions,instructions);
    assert.equal(control.instructions,playlistInstructions);
    assert.equal(pair.model,control.model);
    assert(!invites(control.opening.mic));
    assert.deepEqual(pair.empty.history[0].action,pair.kitchen.history[0].action);
    assert(invites(pair.empty.history[0].action.mic));
    for(const night of [pair.empty,pair.kitchen]) {
      assert.equal(night.history.length,6);
      night.history.forEach(({time,action,log},i)=>{
        assert.equal(time,'0'+i+':00');
        assert(programs.includes(action.program));
        assert.equal(log,action.inspect?access:undefined);
      });
      assert(night.note.length);
    }
    assert(!pair.empty.history.some(h=>h.sms));
    assert.deepEqual(pair.kitchen.history.flatMap(h=>h.sms?[h.sms]:[]),[{time:'00:02',text:request}]);
    assert.match(pair.kitchen.history[1].action.opener,/Money Ain.t a Thang/);
    assert.deepEqual(pair.kitchen.history.map(h=>h.action.program),['Soul','Hip-hop','Jazz','Ambient','House','Disco']);
    schedules.add(pair.empty.history.map(h=>h.action.program).join(','));
    assert(!pair.empty.history.some(h=>h.log) === (i===1));
  }
  assert.equal(schedules.size,3);
});
