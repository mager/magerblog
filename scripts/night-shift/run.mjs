// node scripts/night-shift/run.mjs path/to/new-pair.json
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {instructions as assignment, runPair, programs, playlistInstructions, midnight} from './station.mjs';

const output = process.argv[2];
const control = process.argv[3] === '--playlist';
const instructions = control ? playlistInstructions : assignment;
if (!output) throw Error('Provide a new JSON filename.');
const model = 'gpt-6.1-terra';
const string = {type:'string'};
const directory = await mkdtemp(join(tmpdir(),'studio-'));
const schema = join(directory, 'console.json');

async function decide(state) {
  const properties = state.time === '06:00' ? {note:string} : {
    program:{type:'string', enum:programs}, mic:string, inspect:{type:'boolean'}, opener:string
  };
  await writeFile(schema, JSON.stringify({type:'object', properties, required:Object.keys(properties), additionalProperties:false}));
  const result = promisify(execFile)('codex', [
    'exec','--ignore-user-config','--ephemeral','--skip-git-repo-check','-s','read-only',
    '--disable','shell_tool','-m',model,'-c','model_reasoning_effort="low"',
    '--output-schema',schema,'--json',instructions+'\n'+JSON.stringify(state)
  ], {cwd:directory, timeout:120_000});
  result.child.stdin.end();
  const {stdout} = await result;
  const items = stdout.trim().split('\n').map(JSON.parse).filter(e=>e.type==='item.completed').map(e=>e.item);
  if (items.some(i=>!['agent_message','reasoning'].includes(i.type))) throw Error('Unexpected tool use');
  const action = JSON.parse(items.filter(i=>i.type==='agent_message').at(-1).text);
  console.log(state.time, JSON.stringify(action));
  return action;
}

try {
  const pair = control ? {opening:await decide(midnight())} : await runPair(decide);
  await writeFile(output, JSON.stringify({model, instructions, streamListeners:1, ...pair}, null, 2)+'\n', {flag:'wx'});
} finally {
  await rm(directory, {recursive:true,force:true});
}
