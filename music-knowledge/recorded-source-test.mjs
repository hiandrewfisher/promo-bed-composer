import assert from 'node:assert/strict';import fs from 'node:fs';import * as N from './native-arrangement.mjs';import * as T from './thematic-orchestrator.mjs';
const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8');
const grab=(start,end)=>html.slice(html.indexOf(start),html.indexOf(end,html.indexOf(start)));
const audit=new Function(grab('function recordingSourceAudit','const PBCChannels=')+';return recordingSourceAudit')();
const note={role:'lead',selectedInstrument:'cello',sample:'deep/cello-sus-1/60',actualSources:[{kind:'primary',sample:'deep/cello-sus-1/60'}]};
assert(audit([note]).pass);assert(!audit([{...note,actualSources:[...note.actualSources,{kind:'corpus modal synthesis'}]}]).pass);assert(!audit([{...note,actualSources:[{kind:'primary',sample:'other'}]}]).pass);
const locks=new Function(grab('function instrumentLocks','function channelEdits')+';return instrumentLocks')();assert.deepEqual(locks({chan:{lead:{kind:'instrument',id:'cello'},bass:{kind:'instrument',id:'bass'},drums:{kind:'bus'}}}),{lead:'cello',bass:'bass'});assert.equal(locks({chan:{lead:{kind:'instrument',id:'cello'}},ch:{lead:{id:'flute'}}}).lead,'flute');
const render=grab('async function render(o,onStep)','let c,chosenSeed');assert(!render.includes('cinematic.render'));assert(!html.includes('PBCModalChain?.addNote('));assert(!html.includes('PBCModalChain?.percussion('));
console.log('Recorded primary source, synthetic-source rejection, effects-edit identity locks and shared renderer checks passed.');