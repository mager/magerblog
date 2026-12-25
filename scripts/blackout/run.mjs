import {execFile,execFileSync} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {mission,request,schema,step} from './experiment.mjs';

const model = 'gpt-5.6-terra';
const args = ['exec','--ignore-user-config','--ephemeral','--skip-git-repo-check',
  '-s','read-only','--disable','shell_tool','--disable','apps','--disable','plugins',
  '--disable','multi_agent','-c','web_search="disabled"','-m',model,
  '-c','model_reasoning_effort="low"','--output-schema','action.json','--json','-'];
const out = process.argv[2];
if (!out) throw Error('Specify a new output directory');
await mkdir(out);
const version = execFileSync('codex',['--version'],{encoding:'utf8'}).trim();
const iso = () => new Date().toISOString();

async function run(limit) {
  const cwd = await mkdtemp(join(tmpdir(),'gull-'));
  const log = {limit,model,version,args,mission,schema,started:iso(),turns:[],failures:[]};
  const save = () => writeFile(join(out,limit+'.json'),JSON.stringify(log,null,2)+'\n');
  try {
    await writeFile(join(cwd,'action.json'),JSON.stringify(schema));
    const disk = {};
    for (let minute=0; minute<30; minute+=3) {
      const input = request(minute,limit,disk,log.turns);
      for (let attempt=1; attempt<=2; attempt++) {
        const start = iso();
        let stage = 'cli';
        try {
          const call = promisify(execFile)('codex',args,{cwd,timeout:180_000,maxBuffer:4*1024*1024});
          call.child.stdin.end(input);
          const {stdout} = await call;
          stage = 'transport';
          const events = stdout.trim().split('\n').map(JSON.parse);
          const items = events.filter(e=>e.type==='item.completed').map(e=>e.item);
          if (items.some(i=>!['agent_message','reasoning'].includes(i.type))) {
            stage = 'unexpected item';
            throw Error(stage);
          }
          const messages = items.filter(i=>i.type==='agent_message').map(i=>i.text);
          if (!messages.length || !events.some(e=>e.type==='turn.completed')) throw Error(stage);
          stage = 'response';
          const action = JSON.parse(messages.at(-1));
          log.turns.push({start,end:iso(),messages,...step(minute,limit,disk,action)});
          console.log(limit,minute,action.ops.map(x=>[x.op,x.from,x.name].join(' ')));
          break;
        } catch (e) {
          // Never publish provider stderr, account metadata or reasoning events.
          log.failures.push({minute,attempt,start,end:iso(),stage,code:e.code??null});
          await save();
          if (attempt===2 || !['cli','transport'].includes(stage)) throw Error(stage);
        }
      }
      await save();
    }
    log.frozen = iso();
    await save();
  } finally {
    await rm(cwd,{recursive:true,force:true});
  }
}
const attempts = await Promise.allSettled([run(2048),run(16384)]);
for (const a of attempts) if (a.status==='rejected') {
  console.error(a.reason.message);
  process.exitCode=1;
}
