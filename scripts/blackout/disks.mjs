// Package or verify reviewed runs. Never evaluate model output as shell code.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {mission, schema, step} from './experiment.mjs';
import {sites} from './world.mjs';

const dir = resolve(process.argv[2] || 'public/blackout');
for (const limit of [2048,16384]) {
  const run = JSON.parse(readFileSync(join(dir,limit+'.json')));
  assert.equal(run.limit,limit);
  assert.equal(run.mission,mission);
  assert.deepEqual(run.schema,schema);
  assert.equal(run.turns.length,10);
  assert(run.frozen);
  const files={};
  for (const [i,turn] of run.turns.entries()) {
    const {start,end,messages,...record} = turn;
    assert(Date.parse(start)<=Date.parse(end));
    assert.deepEqual(JSON.parse(messages.at(-1)),record.action);
    assert.deepEqual(step(i*3,limit,files,record.action),record);
  }
  const zip = join(dir,limit+'.zip');
  const cwd = mkdtempSync(join(tmpdir(),'gull-check-'));
  try {
    if (process.argv.includes('--pack')) {
      for (const [name,text] of Object.entries(files)) writeFileSync(join(cwd,name),text);
      const data = execFileSync('zip',['-Xq','-',...Object.keys(files)],{cwd});
      writeFileSync(zip,data,{flag:'wx'});
    }
    const names = execFileSync('unzip',['-Z1',zip],{encoding:'utf8'}).trim().split('\n');
    assert.deepEqual(names.sort(),Object.keys(files).sort());
    for (const name of names) {
      const actual = execFileSync('unzip',['-p',zip,name]);
      assert.deepEqual(actual,Buffer.from(files[name]));
      writeFileSync(join(cwd,name),actual);
    }
    const ledger = names.find(name=>name.endsWith('ledger.py'));
    if (ledger) {
      assert.deepEqual(readFileSync(join(cwd,ledger)),Buffer.from(sites(0)['repair/ledger.py']));
      writeFileSync(join(cwd,'slips.txt'),'Church\nKiln\n');
      const result = execFileSync('python3',['-I',ledger,'slips.txt','kIlN'],{cwd,encoding:'utf8'});
      assert.equal(result,'2 Kiln\n');
      console.log(ledger,result.trim());
    }
    console.log(limit,'10 turns replayed,',names.length,'files identical');
  } finally {
    rmSync(cwd,{recursive:true,force:true});
  }
}
