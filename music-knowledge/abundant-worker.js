/* Score-only Abundant Music worker. No synthesizer is loaded. */
function logit() {}
importScripts('./vendor/abundant-music.js?v=1');
function generate(seed,opts){
 const info=new GenInfo(),rng=new MersenneTwister(seed>>>0),result={};
 const tempo=Math.max(45,Math.min(180,Number(opts.tempo)||104)),dark=opts.family==='dark'||Number(opts.family)===3,activity=Math.max(0,Math.min(1,(opts.activity??50)/100));
 info.tempoRange=[Math.max(45,Math.round(tempo-5)),Math.min(180,Math.round(tempo+5))];
 info.timeSignature2Likelihood=0;info.timeSignature3Likelihood=0;info.timeSignature4Likelihood=1;
 info.minorScaleLikelihood=dark?3:1;info.majorScaleLikelihood=dark?.4:1.5;
 info.songIntroProbability=.12;info.songEndProbability=.8;info.noMelodyPartSongStructureLikelihoodMultiplier=dark?1:.25;
 info.strictBuildSongStructureLikelihoodMultiplier=dark?2:.6;info.buildSongStructureLikelihoodMultiplier=dark?2:1;
 info.verseChorusSongStructureLikelihoodMultiplier=dark?.4:1.5;info.verseChorusBridgeSongStructureLikelihoodMultiplier=dark?.4:1.4;
 info.percussionFillProbabilities=[dark?.05:.1+.15*activity];info.useNaturalTempoChanges=false;info.endSongTempoChangeProbability=0;
 const module=createTestModule(rng.genrand_int31(),info,result),render=new RenderData(),state=new RenderState(module,render),structure=module.structures[0],sections=[0];
 structure.references=structure.references.slice(0,Math.min(40,Math.max(8,Math.ceil((opts.beats||64)/6)+4)));
 structure.renderBatch(state,()=>sections.push(state.sectionTime));render.sort();
 return {seed,length:state.sectionTime,sections,structure:result.songStructureInfo,render:JSON.parse(render.toNetJSON())};
}
self.onmessage=e=>{const {id,opts,seeds}=e.data;try{const scores=[],errors=[];for(const seed of seeds){postMessage({id,stage:'Writing complete score '+(scores.length+errors.length+1)+'/'+seeds.length});try{scores.push(generate(seed,opts))}catch(err){errors.push({seed,error:String(err?.message||err)})}}if(!scores.length)throw Error(errors.map(x=>x.error).join('; '));postMessage({id,scores,errors})}catch(err){postMessage({id,error:String(err?.message||err)})}};
