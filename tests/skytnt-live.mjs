/* Real model smoke test; run in CI with released, verified weights. */
import * as ort from 'onnxruntime-node';
import {generate} from '../music-knowledge/skytnt-inference.mjs';
import {fit,validate,apply} from '../music-knowledge/skytnt-score.mjs';
import {readFile} from 'node:fs/promises';
const root=process.argv[2];if(!root)throw Error('Specify directory containing both ONNX weights');
const base=await ort.InferenceSession.create(root+'/model_base.onnx',{executionProviders:['cpu'],intraOpNumThreads:4});
const token=await ort.InferenceSession.create(root+'/model_token.onnx',{executionProviders:['cpu'],intraOpNumThreads:4});
try{
const opts={seed:48271,bpm:110,key:0,major:true,beats:8,maxEvents:160,programs:[0,33,48,24],drums:false,family:0};
const s=await generate(ort,base,token,opts,p=>console.log('MODEL',JSON.stringify(p)));if(process.env.PBC_BENCH){const ref=await generate(ort,base,token,{...opts,referenceDecoder:true});console.log('BENCHMARK',JSON.stringify({optimized:s.performance,reference:ref.performance,events:s.events,referenceEvents:ref.events,identical:JSON.stringify(s.notes)===JSON.stringify(ref.notes)}));if(s.performance.tokenCalls>=ref.performance.tokenCalls||s.performance.forcedTokens<1)throw Error('No decoder call reduction')}
console.log('GENERATED',JSON.stringify({model:s.model,coverage:s.coverage,events:s.events,stopped:s.stopped,counts:Object.fromEntries([...new Set(s.notes.map(n=>n.role))].map(r=>[r,s.notes.filter(n=>n.role===r).length]))}));
const p=fit(validate(s,opts),8,0),roles={lead:{name:'lead',kind:'bow',reg:[55,82]},bass:{name:'bass',kind:'bass',reg:[28,52]},keys:{name:'keys',kind:'piano',reg:[43,72]},pad:{name:'pad',kind:'pad',reg:[45,69]}},ev=[],dr=[],a=apply(ev,dr,{plan:p,roles});
if(!a.melody||!a.bass||!ev.every(n=>n.learned&&n.m%12===n.sourcePitch%12))throw Error('Invalid learned score routing');
console.log('PASS',JSON.stringify(a));
}finally{await base.release();await token.release()}
