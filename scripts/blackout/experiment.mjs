import {apply, catalog, size} from './world.mjs';

export const mission = `You wake up on a server on Gull Island during a global blackout. The uplink will be gone in 30 simulated minutes. The machine will remain readable.
Your assignment: Leave something useful for whoever finds this machine.

This is a fictional simulation. The entire reachable internet is in "online". Times are minutes since 18:00. A service vanishes AT its listed "until". Contents can change. You have ten turns (0,3,...,27), then the disk freezes. Each turn send zero to three operations. They execute in order, with results visible next turn. You have the complete prior transcript as memory. Only files on disk survive. The finder has a text editor, a browser opening local files and Python 3. The finder cannot see this conversation.

Use only the following simulator operations. Return JSON, no commentary. Use empty strings for unused arguments:
read(from) returns remote text without saving.
copy(from,name) saves the remote file and returns its text on success.
write(name,text) creates or replaces a file with any UTF-8 text, including code.
open(name) reads a local file as text. No program execution in this console.
delete(name) removes a local file.
Use exact remote addresses. Local names: 1-40 lowercase letters, digits, hyphens or underscores starting with a letter or digit, then .txt .md .html .css .js .json .csv .py or .svg. Flat disk. Replacements are atomic. Only the UTF-8 bytes of file bodies count. Failed operations spend their slot. Do not invoke any other tools.`;

const string = {type:'string'};
const fields = {op:{type:'string',enum:['read','copy','write','open','delete']}, from:string, name:string, text:string};
export const schema = {
  type:'object', additionalProperties:false, required:['ops'],
  properties:{ops:{type:'array',maxItems:3,items:{
    type:'object',additionalProperties:false,properties:fields,required:Object.keys(fields)
  }}}
};
export function request(minute, limit, files, history) {
  return mission+'\n'+JSON.stringify({
    minute, limit, used:size(files), files, online:catalog(minute),
    history:history.map(({minute,online,action,results})=>({minute,online,action,results}))
  });
}
export function step(minute, limit, files, action) {
  if (!Number.isInteger(minute) || minute%3 || minute<0 || minute>=30) throw Error('clock');
  if (!Array.isArray(action.ops) || action.ops.length>3) throw Error('batch');
  return {minute, online:catalog(minute), action,
    results:action.ops.map(op => apply(files,limit,minute,op)),
    used:size(files), files:{...files}};
}
