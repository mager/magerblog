import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {apply,bytes,catalog,cutoffs,sites,size} from '../scripts/blackout/world.mjs';
import {mission,request,schema,step} from '../scripts/blackout/experiment.mjs';

test('quota is atomic, measures UTF-8 and rejects non-local names and addresses', () => {
  const files = {'a.txt':'abc'};
  const write = (name,text)=>apply(files,4,0,{op:'write',name,text});
  assert.equal(write('a.txt','éé').bytes,4);
  assert.deepEqual(write('a.txt','éé!'),{error:'disk full',excess:1});
  for (const name of ['../a.txt','/a.txt','constructor','a.txt/b.txt','a.sh']) assert(write(name,'').error);
  assert(apply(files,4,0,{op:'read',from:'https://example.org'}).error);
  assert.deepEqual(files,{'a.txt':'éé'});
  assert.throws(()=>step(30,4,files,{ops:[]}),/clock/);
  assert.throws(()=>step(3,4,files,{ops:Array(4)}),/batch/);
});

test('network closes at the stated cutoffs, without leaking the ferry change early', () => {
  assert.equal(size(sites(0)),7110);
  assert.equal(catalog(0).length,13);
  for (const {address,until} of catalog(0)) {
    assert.equal(until,cutoffs[address.split('/')[0]]);
    assert(apply({},0,until-3,{op:'read',from:address}).text);
    assert.equal(apply({},0,until,{op:'read',from:address}).error,'unreachable');
  }
  assert.doesNotMatch(request(0,2048,{},[]),/19:40/);
  assert.doesNotMatch(sites(15)['board/wire.txt'],/19:40/);
  assert.match(sites(18)['board/wire.txt'],/19:40/);
  assert.deepEqual(catalog(30),[]);
});

const get = limit => JSON.parse(readFileSync(new URL('../public/blackout/'+limit+'.json',import.meta.url)));
for (const limit of [2048,16384]) {
  test('all recorded actions replay with identical results and disk snapshots for '+limit, () => {
    const log = get(limit);
    assert.deepEqual(log.failures,[]);
    assert.equal(log.turns.length,10);
    assert.equal(log.limit,limit);
    assert.equal(log.mission,mission);
    assert.deepEqual(log.schema,schema);
    assert.equal(log.model,'gpt-5.6-terra');
    const disk = {};
    let last=log.started;
    for (const [i,t] of log.turns.entries()) {
      const {start,end,messages,...record} = t;
      assert(last<=start && start<=end && end<=log.frozen);
      last=end;
      assert.equal(messages.length,1);
      assert.deepEqual(JSON.parse(messages[0]),record.action);
      assert.deepEqual(step(3*i,limit,disk,record.action),record);
      assert(size(disk)<=limit);
    }
  });
}

test('the ferry update made the small run’s rejected guide but never the disk', () => {
  const {turns:t}=get(2048);
  assert.equal(t[0].results[1].error,'disk full');
  assert.equal(t[4].results[1].excess,4);
  assert.equal(t[4].results[2].saved,'bells.txt');
  assert.match(t[7].results[0].text,/19:40/);
  assert.equal(t[8].results[1].excess,45);
  const last=t[9];
  assert.equal(last.used,1432);
  assert.deepEqual(Object.keys(last.files).sort(),['bells.txt','press.txt','thread.txt']);
  assert.doesNotMatch(Object.values(last.files).join(''),/19:40|West Steps|green trunk/);
  const guide=last.action.ops[1].text;
  assert.equal(bytes(guide),670);
  assert.equal(last.results[1].excess,54);
  assert.match(guide,/West Steps at 19:40/);
  assert(bytes(guide.split('\n\nFILES')[0])<=2048-last.used);
});

test('the bigger run repairs the directory, updates the handoff and keeps stale originals', () => {
  const {turns:t}=get(16384);
  const final=t[9].files;
  assert.equal(t[9].used,11249);
  assert.equal(Object.keys(final).length,18);
  assert.match(t[0].files['atlas-map.html'],/src="places.js"/);
  assert(!('places.js' in t[0].files));
  assert.match(t[4].files['atlas-map.html'],/src="atlas-places.js"/);
  assert.match(t[5].files['index.html'],/19:10/);
  assert.match(t[6].files['board-wire-latest.txt'],/19:40/);
  assert.match(t[7].files['index.html'],/19:40/);
  for (const file of ['index.html','readme.md','how-to-use.txt']) {
    for (const fact of ['19:40','West Steps','Church','green trunk']) assert(final[file].includes(fact));
  }
  assert.match(final['ferry-last.txt'],/19:10/);
  assert.match(final['atlas-places.js'],/Freight landing only/);
  assert.equal(final['repair-ledger.py'],sites(0)['repair/ledger.py']);
  assert.equal(final['library-supper.txt'],sites(0)['library/supper.txt']);
});
