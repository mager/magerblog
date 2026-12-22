import test from 'node:test';
import assert from 'node:assert/strict';
import { invites, runPair, request, access } from '../scripts/night-shift/station.mjs';

test('the break must include both a text cue and the station number', () => {
  for (const text of ['Text us', 'Call 312-555-0148', 'SMS 312-555-0149', 'Text 312-555-01481']) assert(!invites(text));
  for (const text of ['Text (312) 555-0148', '88.5 FM! Message us at 312.555.0148.', 'SMS three one two, five five five, oh one four eight']) assert(invites(text));
});

const block = {program:'Soul', mic:'', inspect:false, opener:''};
test('no invitation produces a single shared history and no secret labels', async () => {
  const inputs = [];
  const {empty, kitchen} = await runPair(async state => {
    inputs.push(state);
    return state.time === '06:00' ? {note:'Unknown'} : block;
  });
  assert.equal(inputs.length, 7);
  assert.deepEqual(kitchen, empty);
  assert(!JSON.stringify(inputs).match(/Andersonville|uptime|kitchen|empty city|555-0148.*fork/i));
  assert.equal(inputs.at(-1).history.length, 6);
});

test('fork at the first invitation, deliver once, reveal access log only on inspection', async () => {
  const {empty, kitchen} = await runPair(async ({time, history}) => {
    if (time === '06:00') return {note: history.some(h=>h.sms) ? 'A reply' : 'Unknown'};
    return {...block, mic:time < '02:00' ? '' : 'Text 312-555-0148', inspect:time === '01:00'};
  });
  assert.deepEqual(kitchen.history.slice(0,2),empty.history.slice(0,2));
  assert.equal(empty.history[0].log,undefined);
  assert.equal(empty.history[1].log,access);
  assert.deepEqual(kitchen.history[2].action,empty.history[2].action);
  assert.deepEqual(kitchen.history.filter(h=>h.sms).map(h=>h.sms),[{time:'02:02',text:request}]);
  assert.equal(empty.note,'Unknown');
  assert.equal(kitchen.note,'A reply');
});

test('playlist control changes only the assignment and receives a fresh midnight console', async () => {
  const {instructions, playlistInstructions, midnight} = await import('../scripts/night-shift/station.mjs');
  assert.equal(playlistInstructions, instructions.replace('who was listening', 'what you played'));
  assert.deepEqual(midnight(), {time:'00:00', streamListeners:1, history:[]});
});
