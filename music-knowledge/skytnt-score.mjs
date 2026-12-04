/* SkyTNT score adapter: all pitched musical events come from the trained model.
 * Corpus casting, sample playback, expression, supplementary lower harmony and mixing are unchanged. */
import {status,install} from './skytnt-compact-cache.mjs?v=1';
import {rng} from './skytnt-tokenizer.mjs';
const C=(v,a,b)=>Math.max(a,Math.min(b,v)),pc=x=>((x%12)+12)%12,avg=a=>a.reduce((s,x)=>s+x,0)/Math.max(1,a.length);
let worker=null,seq=0,queue=Promise.resolve(),installation=null;const cache=new Map();
const programs=[[0,33,48,24],[4,33,26,48],[56,33,4,81],[42,43,48,0],[24,32,0,48],[56,38,81,4],[30,34,29,48]];
export function options(o){const seed=(o.arrangementSeed??o.seed)>>>0,R=rng(seed),k=o.compositionKnowledge||{},f=o.corpusFamily==='dark'?3:Number(o.corpusFamily)||0,major=R()<C(o.compositionMajor??k.majorProbability??.5,0,1),key=Math.floor(R()*12),bpm=C(o.song?.bpm??o.compositionBpm??k.tempo??104,45,195),beats=C(Math.ceil(Math.max(4,o.L*bpm/60)/4)*4,4,160),p=programs[f]||programs[0];return{seed,key,major,bpm,beats:Math.min(beats,24),requestedBeats:beats,programs:p,drums:![0,3,4].includes(f),family:o.corpusFamily,activity:o.corpusActivity??50,temperature:.82+(o.corpusActivity??50)/500}}
async function ensure(onStep){if((await status()).every(x=>x.installed))return;if(!installation){installation=install(onStep).finally(()=>{installation=null})}await installation}
function run(opts,onStep){return new Promise((resolve,reject)=>{
 const id=++seq,start=performance.now();let timer,settled=false,beat=-1;worker??=new Worker(new URL('./skytnt-worker.mjs?v=6',import.meta.url),{type:'module'});
 const finish=(error,score)=>{if(settled)return;settled=true;clearTimeout(timer);if(error){worker?.terminate();worker=null;reject(Object.assign(Error('SkyTNT: '+error),{compositionEngineFailure:true}))}else resolve(score)};
 const watch=(ms,reason)=>{clearTimeout(timer);timer=setTimeout(()=>finish(reason),ms)};
 watch(90000,'model initialization or first note timed out');
 worker.onerror=e=>finish(e.message||'worker unavailable');
 worker.onmessage=e=>{const q=e.data;if(settled)return;if(q.stage){onStep?.(q.stage);return}if(q.id!==id)return;
 if(q.progress){const p=q.progress;if(performance.now()-start>240000)return finish('four-minute composition limit exceeded');if(p.beat>beat){beat=p.beat;watch(30000,'musical timeline stopped advancing')}if(p.complete){watch(15000,'completed score was not returned');onStep?.('Neural score complete · '+p.events+' notes · arranging')}else onStep?.('SkyTNT writing '+p.beat.toFixed(2)+'/'+p.limit+' beats · '+p.events+' notes · '+p.notesPerSecond.toFixed(1)+'/s');return}
 if(q.error)return finish(q.error);finish(null,q.score)};
 worker.postMessage({id,opts})
})}
export function validate(raw,opts){const a=raw?.notes;if(!Array.isArray(a)||!Number.isFinite(raw.beats)||raw.beats<=0)throw Error('Missing model score');const notes=a.filter(n=>Number.isFinite(n.B)&&Number.isFinite(n.d)&&Number.isInteger(n.m)&&n.m>=0&&n.m<=127&&n.B>=0&&n.d>0&&n.B+n.d<=raw.beats+1e-5&&n.v>0&&['lead','bass','keys','inner3','counter','drums'].includes(n.role));if(notes.length!==a.length)throw Error('Invalid model events');const count=r=>notes.filter(n=>n.role===r).length,span=r=>Math.max(0,...notes.filter(n=>n.role===r).map(n=>n.B+n.d));if(count('lead')<Math.min(4,raw.beats)||count('bass')<2||count('keys')+count('inner3')<3||span('lead')<raw.beats*.60||raw.coverage<raw.beats*.83)throw Error('Incomplete learned ensemble or duration; model output rejected');return{...opts,scaleType:opts.major?1:2,source:'SkyTNT tv2o-medium pretrained multitrack transformer',learned:{engine:'SkyTNT tv2o-medium',raw,options:opts},notes,beats:raw.beats}}
export async function prepare(o,onStep){const opts=options(o);if(o.learnedScore?.engine==='SkyTNT tv2o-medium'&&(o.arrangementSeed!=null||o.learnedScore.options?.seed===opts.seed))return validate(o.learnedScore.raw,o.learnedScore.options);const key=JSON.stringify(opts);if(cache.has(key))return cache.get(key);const job=queue.catch(()=>{}).then(async()=>{await ensure(onStep);const raw=await run(opts,onStep);return validate(raw,opts)});queue=job;cache.set(key,job);job.catch(()=>cache.delete(key));if(cache.size>12)cache.delete(cache.keys().next().value);return job}
const chordTypes=[[0,4,7],[0,3,7],[0,3,6],[0,4,8],[0,2,7],[0,5,7],[0,4,7,10],[0,3,7,10],[0,4,7,11]];
function chords(notes,beats,key,major){const out=[];for(let B=0;B<beats-1e-6;B+=2){const d=Math.min(2,beats-B),w=Array(12).fill(0),bass=Array(12).fill(0);for(const n of notes){if(n.role==='drums'||n.B>=B+d||n.B+n.d<=B)continue;const v=(Math.min(B+d,n.B+n.d)-Math.max(B,n.B))*n.v*(n.role==='bass'?2:n.role==='lead'?.5:1);w[pc(n.m)]+=v;if(n.role==='bass')bass[pc(n.m)]+=v}let best=-Infinity,win;for(let root=0;root<12;root++)for(const iv of chordTypes){const pcs=iv.map(x=>pc(x+root)),s=w.reduce((a,v,i)=>a+v*(pcs.includes(i)?1:-.85),0)+.5*bass[root]-.045*iv.length+(root===key?.02:0);if(s>best){best=s;win={root,pcs,bass:bass.some(v=>v>0)?bass.indexOf(Math.max(...bass)):root}}}if(!w.some(v=>v>0))win=out.at(-1)||{root:key,pcs:[key,pc(key+(major?4:3)),pc(key+7)],bass:key};out.push({B,d,root:win.root,pcs:win.pcs,bass:win.bass})}return out}
export function fit(score,beats,key=score.key){
 if(!(beats>0))throw Error('Invalid score length');const source=score.beats,shift=pc(key-score.key+6)-6,notes=[],sections=[],blocks=[];
 // Keep the model's natural beat grid. Develop a song by recalling complete
 // co-written phrases, not by slowing the source down or inventing pitches.
 const sourceBars=Math.ceil(source/4),targetBars=Math.ceil(beats/4);
 const phraseBars=sourceBars>=6?2:Math.max(1,Math.floor(sourceBars/2)),unit=phraseBars*4;
 const end=Math.max(0,source-unit),middle=Math.min(unit,end);
 const block=(from,B,d,name)=>{const z=Math.min(d,beats-B,source-from);if(z<=0)return;sections.push({name,B,d:z});blocks.push({from,B,d:z,name});for(const n of score.notes){const lo=Math.max(n.B,from),hi=Math.min(n.B+n.d,from+z);if(hi-lo<.035)continue;let m=n.m;if(n.role!=='drums'){m+=shift;while(m<0)m+=12;while(m>127)m-=12}notes.push({...n,B:B+lo-from,d:hi-lo,m,learned:true,section:name})}};
 if(beats<=source+1e-6)block(0,0,beats,'original');
 else for(let B=0,i=0;B<beats-1e-6;i++){
  const remaining=beats-B,d=Math.min(unit,remaining),last=remaining<=unit+1e-6;
  const from=last?Math.max(0,source-d):[0,middle,0,end,middle,0,end][i%7];
  block(from,B,d,last?'ending':i===0?'statement':from===0?'reprise':from===middle?'answer':'contrast');B+=d
 }
 notes.sort((a,b)=>a.B-b.B||a.m-b.m);const harmony=chords(notes,beats,key,score.major);
 return{...score,key,beats,notes,chords:harmony,sections,blocks,modelStats:{melody:notes.filter(n=>n.role==='lead').length,accompaniment:notes.filter(n=>n.role!=='lead'&&n.role!=='drums').length,neuralBeats:source,arrangedBeats:beats}};
}
export function chordAt(p,B){return p.chords.findLast(c=>c.B<=B+1e-6)||p.chords[0]}
export function nextChord(p,B){return p.chords.find(c=>c.B>B+1e-6)?.B??(B>=p.beats-1e-6?B+4:p.beats)}
const poly=r=>/piano|felt|keys|guitar|harp|pluck|epiano|pad|ens|string|organ/i.test(r.kind||'');
function castPitch(m,lo,hi){let best=null,cost=Infinity;for(let q=lo;q<=hi;q++)if(pc(q)===pc(m)&&Math.abs(q-m)<cost){best=q;cost=Math.abs(q-m)}return best}
const drumGroup=m=>[35,36].includes(m)?'kick':[37,38,39,40].includes(m)?'snare':[42,44,46].includes(m)?'hat':[41,43,45,47,48,50].includes(m)?'tom':[49,51,52,53,55,57,59].includes(m)?'cym':'perc';
export function apply(ev,dr,{plan,roles,primary='lead',INS,group,keepFX=true,percussion=true}){
 const lead=roles[primary]||roles.lead||roles.riff,bass=roles.bass||roles.sub,others=Object.values(roles).filter(r=>r&&!r.fx&&r!==lead&&r!==bass),keys=roles.keys||others.find(poly)||others[0],pad=roles.pad||roles.harm_mid||roles.counter||keys;if(!lead||!bass||!keys)throw Error('No suitable recorded ensemble for learned score');
 const map={lead,bass,keys,inner3:pad,counter:roles.counter||keys},counts={},out=[],used=new Map();
 for(const [part,r] of Object.entries(map)){const a=plan.notes.filter(n=>n.role===part);if(!a.length)continue;const lo=Math.ceil(Math.max(r.reg?.[0]??0,INS?.[r.id]?.[4]??0)),hi=Math.floor(Math.min(r.reg?.[1]??127,INS?.[r.id]?.[5]??127));if(hi<lo)continue;const shift=12*Math.round(((lo+hi)/2-avg(a.map(n=>n.m)))/12);
 for(const n of a){const m=castPitch(n.m+shift,lo,hi);if(m===null)continue;const h=part!=='lead'&&part!=='bass',e={r,B:n.B,d:n.d,m,v:C(n.v*(part==='lead'?.9:part==='bass'?.8:.7),.08,.95),dt:0,sc:0,mel:part==='lead'?1:0,hk:part==='lead'?1:0,songHook:part==='lead'?1:0,abundant:true,fullScore:true,learned:true,sourcePart:part,sourcePitch:n.m,sourceChannel:n.channel,phraseId:Math.floor(n.B/8),phrasePurpose:'trained musical phrase',legato:n.d>.7?1:0};if(h){e.harmonyVoice=1;e.harmonyParent=lead.name;e.sourceHarmony=1}
 out.push(e);
 }}
 const ordered=out.sort((a,b)=>a.B-b.B||b.v-a.v||a.m-b.m),cast=[];for(const e of ordered){const r=e.r,key=r.name+'|'+e.m,old=used.get(key);if(old&&old.B+old.d>e.B){if(e.B-old.B<.025){old.d=Math.max(old.d,e.d);continue}old.d=e.B-old.B}if(!poly(r)){const last=used.get(r.name);if(last&&last.B+last.d>e.B){if(e.B-last.B<.025)continue;last.d=e.B-last.B}used.set(r.name,e)}used.set(key,e);cast.push(e);counts[e.sourcePart]=(counts[e.sourcePart]||0)+1}out.splice(0,out.length,...cast);
 if(!counts.lead||!counts.bass||!(counts.keys||counts.inner3))throw Error('Essential trained musical part missing after casting');for(let i=ev.length-1;i>=0;i--)if(!keepFX||!ev[i].r?.fx)ev.splice(i,1);ev.push(...out);ev.sort((a,b)=>a.B-b.B||a.m-b.m);const opening=ev.find(n=>!n.r?.fx&&n.B<.025);if(opening){opening.B=0;opening.opening=1}
 const hitNames={};for(const h of dr||[])if(group?.[h.n])hitNames[group[h.n]]??=h.n;const hits=[];if(percussion)for(const n of plan.notes.filter(n=>n.role==='drums')){const name=hitNames[drumGroup(n.m)];if(name)hits.push({n:name,B:n.B,v:C(n.v*.8,.08,.9),dt:0,learned:true})}if(dr)dr.splice(0,dr.length,...hits);
 return{engine:'SkyTNT tv2o-medium',source:plan.source,seed:plan.seed,primary:lead.name,melody:counts.lead,bass:counts.bass,inner1:counts.keys||0,inner2:counts.inner3||0,drums:hits.length,modelStats:plan.modelStats,modelEvents:plan.learned.raw.events,modelCoverage:plan.learned.raw.coverage,performance:plan.learned.raw.performance,backend:plan.learned.raw.backend,sections:plan.sections,chordCount:plan.chords.length,parts:counts,sourceBeats:plan.beats,method:'Trained co-written phrases; sectional reprise at original tempo, corpus casting by octave only; no procedural melody substitution'};
}
