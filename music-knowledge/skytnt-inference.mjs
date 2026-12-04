/* SkyTNT tv2o-medium autoregressive inference. Compatible with ORT Web and Node.
 * Uses the exported base and token decoder graphs with their actual KV caches.
 * Upstream model: https://github.com/SkyTNT/midi-model (Apache-2.0).
 */
import {events,ids,names,params,width,vocab,decode,prompt,rng,sample,scoreEvents} from './skytnt-tokenizer.mjs';
const C=(v,a,b)=>Math.max(a,Math.min(b,v));
const integers=(start,n)=>Array.from({length:n},(_,i)=>start+i);
const range=(key,min=0,max=params[key].size-1)=>integers(params[key].start+min,max-min+1);
const tensorI=(ort,values,shape)=>new ort.Tensor('int64',BigInt64Array.from(values,x=>BigInt(x)),shape);
const tensorF=(ort,values,shape)=>new ort.Tensor('float32',values,shape);
const release=t=>{try{t?.dispose?.()}catch{}};
function emptyCache(ort,session,heads,dim){const cache={};for(const n of session.inputNames.filter(n=>n.startsWith('past_key_values.')))cache[n]=tensorF(ort,new Float32Array(0),[1,heads,0,dim]);return cache}
function takeCache(session,out,prev){const next={};for(const n of session.inputNames.filter(n=>n.startsWith('past_key_values.'))){const t=out[n.replace('past_key_values','present')];if(!t)throw Error('Missing decoder cache: '+n);next[n]=t}for(const t of Object.values(prev))if(!Object.values(next).includes(t))release(t);return next}
function disposeCache(c){for(const t of Object.values(c||{}))release(t)}
function assertModel(base,token){for(const [s,required] of [[base,['x']],[token,['x','hidden']]])for(const n of required)if(!s.inputNames.includes(n))throw Error('Model input missing: '+n);if(!base.outputNames.includes('hidden')||!token.outputNames.includes('y'))throw Error('Wrong SkyTNT ONNX export');if(base.inputNames.filter(x=>x.startsWith('past_key_values.')).length!==24||token.inputNames.filter(x=>x.startsWith('past_key_values.')).length!==6)throw Error('Unexpected model size; expected tv2o-medium')}
export async function generate(ort,base,token,opts={},progress=()=>{}){
 assertModel(base,token);const limit=C(Math.ceil(opts.beats||32),4,160),R=rng(opts.seed),setup=prompt(opts),rows=setup.rows.slice(),channels=setup.channels.map(x=>x.ch),density=C(Math.round(5+(opts.activity??50)/25),5,9),maxEvents=C(Math.ceil(opts.maxEvents??limit*density+8),16,1800);let baseCalls=0,tokenCalls=0,forcedTokens=0;const startedAt=performance.now();let baseCache=emptyCache(ort,base,16,64),input=rows.slice(),beat=0,sub=0,count=0,stopped='event budget',lastProgress=0,sameBeatEvents=0,sameTickEvents=0,seenTick=new Map();const presence=new Map(setup.channels.map(x=>[x.ch,{count:0,last:-Infinity,end:0}])),essential=setup.channels.filter(x=>x.ch!==9),gap=x=>x.ch===0?2.5:x.ch===1?2.5:x.ch===9?2:4;const due=(at)=>essential.filter(x=>{const q=presence.get(x.ch);return !q.count||at-q.last>=gap(x)});
 try{while(count<maxEvents){
 const x=tensorI(ort,input.flat(),[1,input.length,width]);let bo;try{baseCalls++;bo=await base.run({x,...baseCache})}finally{release(x)}
 baseCache=takeCache(base,bo,baseCache);const hidden=bo.hidden;if(hidden.dims.at(-1)!==1024)throw Error('Unexpected hidden dimension');const hd=await (hidden.getData?.()??hidden.data),state=new Float32Array(hd.slice(hd.length-1024));release(hidden);
 let tc=emptyCache(ort,token,4,256),row=[],event=null,values=[],consumed=0,started=false;
 try{for(let i=0;i<width;i++){
 let allowed;if(i===0)allowed=beat>=limit*.85&&essential.every(x=>presence.get(x.ch).count>=2)&&presence.get(0).end>=limit*.65?[ids.note,2]:[ids.note];else{
 const k=events[event][i-1];if(k==='time1'){const unstarted=essential.some(c=>!presence.get(c.ch).count),ceiling=Math.min(unstarted?0:2,Math.max(0,limit-beat)),floor=!unstarted&&(sameBeatEvents>=density||sub===15&&sameTickEvents>=3)&&ceiling>0?1:0;allowed=range(k,floor,ceiling)}else if(k==='time2')allowed=range(k,values[0]===0?Math.min(15,sub+(sameTickEvents>=3?1:0)):0,15);else if(k==='track'){const at=beat+values[0]+values[1]/16,required=due(at),pool=required.length?required:setup.channels;allowed=pool.map(x=>params.track.start+x.track)}else if(k==='channel'){const c=setup.channels.find(x=>x.track===values[2]);if(!c)throw Error('Invalid score track');allowed=[params.channel.start+c.ch]}else if(k==='pitch'){const c=values[3],j=channels.indexOf(c),bounds=c===9?[35,59]:j===0?[48,91]:j===1?[24,64]:[36,88];allowed=range(k,...bounds);if(values[0]===0&&values[1]===sub){const used=seenTick.get(c);if(used?.size){const unique=allowed.filter(x=>!used.has(x-params.pitch.start));if(unique.length)allowed=unique}}}else if(k==='velocity')allowed=range(k,20,120);else if(k==='duration')allowed=range(k,1,Math.min(128,params.duration.size-1));else allowed=range(k)}
 let id;
 if(allowed.length===1&&!opts.referenceDecoder){id=allowed[0];R();forcedTokens++}
 else{
 const prefix=row.slice(consumed),h=tensorF(ort,started?new Float32Array(0):state,[1,started?0:1,1024]),xx=tensorI(ort,prefix,[1,prefix.length]);let to;try{tokenCalls++;to=await token.run({hidden:h,x:xx,...tc})}finally{release(h);release(xx)}
 started=true;consumed=row.length;tc=takeCache(token,to,tc);const yy=to.y;if(yy.dims.at(-1)!==vocab)throw Error('Model/tokenizer vocabulary mismatch '+yy.dims.at(-1)+' vs '+vocab);const data=await (yy.getData?.()??yy.data),logits=data.subarray(data.length-vocab);release(yy);id=sample(logits,allowed,R,opts.temperature??.88,24,.94)
 }row.push(id);if(i===0){if(id===2){stopped='model EOS';break}event=names[id]}else values.push(id-params[events[event][i-1]].start);
 }}finally{disposeCache(tc)}
 if(row[0]===2)break;const e=decode(row);if(!e||e.name!=='note')throw Error('Invalid decoded note event');sameBeatEvents=e.values[0]===0?sameBeatEvents+1:1;const advanced=e.values[0]!==0||e.values[1]!==sub;sameTickEvents=advanced?1:sameTickEvents+1;if(advanced)seenTick.clear();beat+=e.values[0];sub=e.values[1];if(beat+sub/16>=limit){stopped='requested length';break}const q=presence.get(e.values[3]),at=beat+sub/16;if(!seenTick.has(e.values[3]))seenTick.set(e.values[3],new Set());seenTick.get(e.values[3]).add(e.values[4]);q.count++;q.last=at;q.end=Math.max(q.end,Math.min(limit,at+e.values[6]/16));rows.push(row);input=[row];count++;const p=Math.floor(beat/limit*100);if(count===1||performance.now()-lastProgress>=900){lastProgress=performance.now();progress({events:count,beat:beat+sub/16,limit,percent:C(p,0,100),notesPerSecond:count/Math.max(.001,(performance.now()-startedAt)/1000),baseCalls,tokenCalls,forcedTokens})}
 }const notes=scoreEvents(rows,setup.channels,limit),coverage=notes.length?Math.max(...notes.map(n=>n.B+n.d)):0;progress({events:count,beat:Math.min(limit,Math.max(coverage,beat+sub/16)),limit,percent:100,complete:true,notesPerSecond:count/Math.max(.001,(performance.now()-startedAt)/1000),baseCalls,tokenCalls,forcedTokens});return{seed:opts.seed,model:'SkyTNT tv2o-medium',notes,events:count,coverage,beats:limit,stopped,channels:setup.channels,performance:{baseCalls,tokenCalls,forcedTokens,elapsedMs:Math.round(performance.now()-startedAt)}};
 }finally{disposeCache(baseCache)}
}
