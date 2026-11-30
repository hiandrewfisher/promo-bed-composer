/* Musicianship report: what a producer, arranger and mix engineer would say about a bed.

   PBCMusicianship.report(c, ctx) reads a finished composition (notes, hits, chords, sections)
   and, when given, the rendered mix (ctx.trace, ctx.chan, ctx.mix, ctx.master). It returns:

     elements     every element in the hook vocabulary -- hook, earworm, riff, motif, ostinato,
                  lick, leitmotif, groove, pocket, pulse, syncopation, breakbeat, polyrhythm,
                  drop, bassline, subBass, walkdown, vamp, loop, stab, arpeggio, swell,
                  texture -- each with present, a 0-1 score, the evidence it was judged on,
                  and what to do about it
     melody       range, tessitura, contour, steps vs leaps, climax, phrase lengths, chorus
                  lift, chord tones on strong beats, motif transformations, pitch entropy
     harmony      progression, rhythm, cadence, colour, chromatic chords, harmonization of the
                  tune, harmony placement, clashes, parallel fifths and octaves (tune vs bass)
     rhythm       swing ratio, syncopation, anticipations, ghost notes, backbeat, bass-kick
                  lock, timing spread per part, pulse coverage
     form         sections, energy per section, arc, build, drop, hook returns, ending,
                  full-song checklist
     arrangement  every part: instrument, family, register, density, level; register overlap
                  (masking), melody on top, low-end crowding, shrill melody, ensemble mix
     mix          rendered levels against their targets, melody prominence, balance caps hit,
                  stereo spread, reverb spaces, master loudness
     advice       prioritised, specific fixes
     scores       per category and overall (0-100)

   Everything is measured from the notes; nothing is learned from ratings. Deterministic. */
(function(root){
'use strict';
const VERSION=2;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mod=(a,n)=>((a%n)+n)%n,r2=x=>Number.isFinite(x)?Math.round(x*100)/100:null,r1=x=>Number.isFinite(x)?Math.round(x*10)/10:null;
const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0,median=a=>{if(!a.length)return null;const b=[...a].sort((x,y)=>x-y);return b[b.length>>1]};
const sd=a=>{if(a.length<2)return 0;const m=mean(a);return Math.sqrt(mean(a.map(x=>(x-m)**2)))};
const NOTE=['C','C#','D','Eb','E','F','F#','G','Ab','A','Bb','B'],nm=m=>Number.isFinite(m)?NOTE[mod(Math.round(m),12)]+(Math.floor(Math.round(m)/12)-1):null;
const MAJ=[0,2,4,5,7,9,11],MIN=[0,2,3,5,7,8,10];
const DRUM={k:'kick',kk:'kick',bd:'kick',s:'snare',sn:'snare',rim:'snare',cl:'clap',cp:'clap',h:'hat',ch:'hat',oh:'openhat',ph:'hat',ri:'ride',rd:'ride',cr:'crash',cy:'crash',tb:'perc',sh:'perc',cb:'perc',cg:'perc',bo:'perc',tom:'tom',t1:'tom',t2:'tom',t3:'tom',ft:'tom'};
const drumGroup=n=>DRUM[n]||(/^k/.test(n)?'kick':/^s/.test(n)?'snare':/^(h|oh)/.test(n)?'hat':/^(cr|cy)/.test(n)?'crash':/^t/.test(n)?'tom':'perc');
const FAM_SYN=/^(syn|saw|acid|sub|b808|synth|wobble|supersaw)/;
const WARM=/^(bow|solo|ens|reed|pipe|brass|sax|horn|trumpet|trombone|voice|organ|synlead|synbrass|saw|synth|acid|harmonica|ss|rd|tb|epiano)$/;
const insInfo=id=>{try{const I=(typeof INS!=='undefined'&&INS)||root.INS||root.PBC?.INS;return I&&I[id]||null}catch(e){return null}};

function prep(c,ctx){
 const notes=(c.notes||[]).filter(n=>!n.skip&&n.r&&!n.r.fx&&Number.isFinite(n.m)&&Number.isFinite(n.B)).map(n=>({...n,d:Math.max(.02,n.d||n.dur||.25),role:String(n.r.name||'?')}));
 const hits=(c.hits||[]).filter(h=>!h.skip&&Number.isFinite(h.B)).map(h=>({...h,g:drumGroup(String(h.n||''))}));
 const dt=c.meta?.detail||{},bpb=dt.meter?.[0]||4,bpm=c.bpm||dt.bpm||100;
 const keyPc=Number.isFinite(dt.keyPc)?dt.keyPc:(Number.isFinite(c.key)?mod(c.key,12):0),minor=/min|dor|aeo|phr/.test(String(dt.mode||c.meta?.key||'')),scale=(minor?MIN:MAJ).map(x=>mod(x+keyPc,12));
 const chordAt=B=>{try{if(typeof c._cAt==='function'){const ch=c._cAt(B);if(ch&&ch.pcs)return ch}}catch(e){}return null};
 const end=Math.max(1,...notes.map(n=>n.B+n.d),...hits.map(h=>h.B));
 const voiceEnd=Number.isFinite(dt.voiceEndBeat)?dt.voiceEndBeat:Number.isFinite(ctx.voiceLen)?ctx.voiceLen*bpm/60:null;
 const primary=dt.expression?.songDirector?.primary||dt.expression?.grammar?.role;let tune=notes.filter(n=>n.mel===1&&!n.uni&&!n.sym&&(!primary||n.role===primary));if(tune.length<2)tune=notes.filter(n=>n.role===(primary||'lead')&&!n.uni&&!n.sym&&n.mel!==2);
 // the tune is the top line of the melody part at each onset
 const byOn=new Map();for(const n of tune){const k=Math.round(n.B*8);const o=byOn.get(k);if(!o||n.m>o.m)byOn.set(k,n)}
 tune=[...byOn.values()].sort((a,b)=>a.B-b.B);
 return{c,ctx,dt,notes,hits,bpb,bpm,keyPc,minor,scale,chordAt,end,voiceEnd,tune,sections:Array.isArray(dt.sections)?dt.sections:[]};
}

/* ---------- melody ---------- */
function cells(tune,n){const out=[];for(let i=0;i+n<=tune.length;i++){const w=tune.slice(i,i+n);if(w.at(-1).B-w[0].B>8)continue;
 const iv=[],io=[];for(let j=1;j<n;j++){iv.push(w[j].m-w[j-1].m);io.push(Math.round((w[j].B-w[j-1].B)*4)/4)}out.push({i,B:w[0].B,iv,io,pos:mod(Math.round(w[0].B*4)/4,4)})}return out}
const sig=(a,b)=>a.join(',')+'|'+b.join(',');
function melody(P){
 const t=P.tune,ms=t.map(n=>n.m);if(t.length<2)return{notes:t.length,present:false};
 const ivs=[];for(let i=1;i<t.length;i++)if(t[i].B-t[i-1].B<=2.01)ivs.push(t[i].m-t[i-1].m);
 const steps=ivs.filter(x=>Math.abs(x)>=1&&Math.abs(x)<=2).length,repeats=ivs.filter(x=>x===0).length,leaps=ivs.filter(x=>Math.abs(x)>=5).length,bigLeaps=ivs.filter(x=>Math.abs(x)>=10).length;
 const top=Math.max(...ms),lo=Math.min(...ms),med=median(ms),iTop=t.findIndex(n=>n.m===top),climaxAt=(t[iTop].B-t[0].B)/Math.max(1,t.at(-1).B-t[0].B);
 // phrases: split at rests of a beat or more
 const phr=[];let s=0;for(let i=1;i<=t.length;i++){if(i===t.length||t[i].B-(t[i-1].B+t[i-1].d)>=1){phr.push(t.slice(s,i));s=i}}
 const bars=phr.map(p=>Math.max(.25,(p.at(-1).B+p.at(-1).d-p[0].B)/P.bpb)),pow2=bars.filter(b=>[1,2,4,8].some(x=>Math.abs(b-x)<=.35*x)).length;
 // chord tones on strong beats
 let strong=0,ct=0,inKey=0;for(const n of t){if(P.scale.includes(mod(n.m,12)))inKey++;const f=n.B-Math.floor(n.B);if(f<.02||f>.98){strong++;const ch=P.chordAt(n.B);if(ch&&ch.pcs.includes(mod(n.m,12)))ct++}}
 // chorus lift: tune after the voice vs during
 let lift=null;if(P.voiceEnd){const a=t.filter(n=>n.B<P.voiceEnd).map(n=>n.m),b=t.filter(n=>n.B>=P.voiceEnd).map(n=>n.m);if(a.length>=3&&b.length>=3)lift=mean(b)-mean(a)}
 // hook: the most recurrent interval+rhythm cell, 3-6 notes
 let hook=null;for(let n=6;n>=3;n--){const cnt=new Map();for(const cl of cells(t,n)){const k=sig(cl.iv,cl.io);const e=cnt.get(k)||{n,count:0,at:[],iv:cl.iv,io:cl.io};e.count++;e.at.push(r2(cl.B));cnt.set(k,e)}
  for(const e of cnt.values()){const span=Math.max(...e.iv.map(Math.abs)),moves=e.iv.filter(x=>x!==0).length;if(moves<1)continue;const v=e.count*Math.sqrt(n)*(1+.08*span);if(e.count>=2&&(!hook||v>hook.value))hook={...e,value:v}}}
 // motif transformations of the opening cell (Grok: transpose, invert, retrograde, augment, sequence, displace)
 const tf={exact:0,transposed:0,inverted:0,retrograde:0,augmented:0,diminished:0,displaced:0,sequence:0};let seed=null;
 const c4=cells(t,4);if(c4.length){seed=c4[0];const K=sig(seed.iv,seed.io),inv=sig(seed.iv.map(x=>-x),seed.io),ret=sig([...seed.iv].reverse().map(x=>-x),[...seed.io].reverse()),aug=sig(seed.iv,seed.io.map(x=>x*2)),dim=sig(seed.iv,seed.io.map(x=>x/2));
  let lastT=null;for(const cl of c4.slice(1)){if(cl.B<seed.B+1)continue;const k=sig(cl.iv,cl.io),first=t[cl.i].m;
   if(k===K){if(first===t[seed.i].m)(Math.abs(cl.pos-seed.pos)>.01?tf.displaced++:tf.exact++);else{tf.transposed++;if(lastT!=null&&cl.B-lastT<=4.01)tf.sequence++;lastT=cl.B}}
   else if(k===inv)tf.inverted++;else if(k===ret)tf.retrograde++;else if(k===aug)tf.augmented++;else if(k===dim)tf.diminished++}}
 // pitch-class entropy (bits): predictability vs surprise
 const pcN=new Array(12).fill(0);for(const n of t)pcN[mod(n.m,12)]++;let H=0;for(const x of pcN)if(x){const p=x/t.length;H-=p*Math.log2(p)}
 // ornaments: runs and grace notes (3+ notes inside a beat, mostly stepwise)
 let runs=0;for(let i=0;i+2<t.length;i++){if(t[i+2].B-t[i].B<=1.01&&Math.abs(t[i+1].m-t[i].m)<=3&&Math.abs(t[i+2].m-t[i+1].m)<=3)runs++}
 const roleIds=[...new Set(t.map(n=>n.r.id))],holder=[...new Set(t.map(n=>n.role))];
 return{notes:t.length,present:t.length>=8,players:holder,instruments:roleIds,
  range:{low:nm(lo),high:nm(top),semitones:top-lo,median:nm(med),medianMidi:med,topMidi:top},
  contour:{stepShare:r2(steps/Math.max(1,ivs.length)),repeatShare:r2(repeats/Math.max(1,ivs.length)),leapShare:r2(leaps/Math.max(1,ivs.length)),bigLeaps,climaxAt:r2(climaxAt),climaxNote:nm(top)},
  phrases:{count:phr.length,bars:bars.map(r2),powerOfTwoShare:r2(pow2/Math.max(1,bars.length))},
  chordTonesOnStrongBeats:strong?r2(ct/strong):null,inKeyShare:r2(inKey/t.length),liftSemitones:r1(lift),
  hook:hook?{notes:hook.n,returns:hook.count,at:hook.at.slice(0,12),intervals:hook.iv,rhythm:hook.io}:null,
  motifTransforms:tf,pitchEntropyBits:r2(H),runs,density:r2(t.length/Math.max(1,P.end))};
}

/* ---------- harmony ---------- */
function harmony(P,M){
 const list=Array.isArray(P.dt.chords)?P.dt.chords:[];const syms=list.map(x=>Array.isArray(x)?x[1]:x?.sym||x);
 const uniq=[...new Set(syms)],changes=Math.max(0,list.length-1);
 const colour=syms.filter(s=>/7|9|11|13|add|sus|6/.test(String(s))).length;
 // tonic arrival at the end
 let endTonic=null,chromatic=0,fifthMoves=0;const samples=[];
 for(let B=0;B<P.end;B+=1){const ch=P.chordAt(B);if(ch)samples.push([B,ch])}
 const seq=[];for(const [B,ch] of samples){const k=ch.pcs.join(',');if(!seq.length||seq.at(-1).k!==k)seq.push({B,k,ch})}
 for(const s of seq){if(s.ch.pcs.some(pc=>!P.scale.includes(pc)))chromatic++}
 for(let i=1;i<seq.length;i++){const a=seq[i-1].ch,b=seq[i].ch;const ra=a.root??a.pcs[0],rb=b.root??b.pcs[0];if(Number.isFinite(ra)&&Number.isFinite(rb)&&mod(rb-ra,12)===5)fifthMoves++}
 const last=seq.at(-1)?.ch;if(last){const rt=last.root??last.pcs[0];endTonic=mod(rt,12)===P.keyPc}
 const lastTune=P.tune.at(-1);const tuneEndsHome=lastTune?mod(lastTune.m,12)===P.keyPc||(last&&last.pcs.includes(mod(lastTune.m,12))&&endTonic):null;
 // harmonization of the tune and where it sits
 const h2=P.notes.filter(n=>n.mel===2);let hz=0,above=0,hn=0;
 for(const m of P.tune){if(h2.some(x=>Math.abs(x.B-m.B)<.13&&m.m-x.m>=3&&m.m-x.m<=10))hz++}
 for(const x of h2){const at=P.tune.filter(m=>Math.abs(x.B-m.B)<.13);if(at.length){hn++;if(x.m>Math.max(...at.map(m=>m.m)))above++}}
 // simultaneous clashes between parts (sustained, not passing)
 let pairs=0,semi=0,tri=0;const grid=new Map();for(const n of P.notes){if(n.d<.25)continue;const k=Math.round(n.B*4);(grid.get(k)||grid.set(k,[]).get(k)).push(n)}
 for(const arr of grid.values())for(let i=0;i<arr.length;i++)for(let j=i+1;j<arr.length;j++){if(arr[i].role===arr[j].role)continue;pairs++;const iv=mod(Math.abs(arr[i].m-arr[j].m),12),c=Math.min(iv,12-iv);if(c===1)semi++;else if(c===6)tri++}
 // parallel fifths and octaves between the outer voices (tune and bass)
 const bass=P.notes.filter(n=>/bass|sub/.test(n.role)).sort((a,b)=>a.B-b.B);let par=0,checked=0,prev=null;
 for(const m of P.tune){const b=bass.filter(x=>x.B<=m.B+.05&&x.B+x.d>m.B).at(-1);if(!b)continue;const iv=mod(m.m-b.m,12);if(prev&&prev.m!==m.m&&prev.b!==b.m){checked++;if((iv===7||iv===0)&&iv===prev.iv&&Math.sign(m.m-prev.m)===Math.sign(b.m-prev.b))par++}prev={m:m.m,b:b.m,iv}}
 return{chords:syms.slice(0,32),distinctChords:uniq.length,changes,chordsPerBar:r2(changes/Math.max(1,P.end/P.bpb)),colourShare:r2(colour/Math.max(1,syms.length)),
  chromaticChords:chromatic,fifthResolutions:fifthMoves,endsOnTonic:endTonic,tuneEndsHome,
  tuneHarmonizedShare:r2(hz/Math.max(1,P.tune.length)),harmonyNotes:h2.length,harmonyAboveTuneShare:hn?r2(above/hn):null,
  clashShare:pairs?r2((semi+tri)/pairs):0,semitoneClashes:semi,tritoneClashes:tri,parallelFifthsOctaves:par,outerVoiceMotions:checked};
}

/* ---------- rhythm ---------- */
function rhythm(P){
 const pos=B=>mod(Math.round(B*4),4*P.bpb),depth=p=>p===0?0:p%4===0?1:p%2===0?2:3;
 const pitched=P.notes,all=[...pitched.map(n=>({B:n.B,role:n.role,v:n.v,dt:n.dt})),...P.hits.map(h=>({B:h.B,role:h.g,v:h.v,dt:h.dt}))];
 // syncopation lives in the parts that carry the groove and the tune -- not in hats running eighths:
 // a tune or bass note that starts off the beat and is held across the next one, or a kick/snare off the beat
 const core=pitched.filter(n=>n.mel===1||/bass|riff/.test(n.role)),drums=P.hits.filter(h=>h.g==='kick'||h.g==='snare'||h.g==='clap');
 const held=n=>{const f=n.B-Math.floor(n.B);return f>.05&&f<.95&&n.B+n.d>Math.ceil(n.B)+.05};
 const sync=core.filter(held).length+drums.filter(h=>depth(pos(h.B))>=2).length,off=sync,sixteenth=[...core,...drums].filter(x=>depth(pos(x.B))===3).length;
 const ant=core.filter(held).length,coreN=core.length+drums.length;
 const kick=P.hits.filter(h=>h.g==='kick'),snare=P.hits.filter(h=>h.g==='snare'||h.g==='clap'),hat=P.hits.filter(h=>h.g==='hat'||h.g==='openhat'||h.g==='ride');
 const bass=pitched.filter(n=>/bass|sub/.test(n.role));
 const lock=kick.length?kick.filter(k=>bass.some(b=>Math.abs(b.B-k.B)<=.13)).length/kick.length:null;
 const back=snare.length?snare.filter(s=>{const p=pos(s.B);return p===4||p===12}).length/snare.length:null;
 const ghost=snare.length?snare.filter(s=>(s.v??1)<.35).length/snare.length:null;
 const kickOff=kick.length?kick.filter(k=>depth(pos(k.B))>=2).length/kick.length:null;
 // swing: where off-beat eighths land in real time between two beats
 let swing=null;try{if(typeof P.c._beatTime==='function'){const r=[];for(const n of [...hat,...pitched]){const f=n.B-Math.floor(n.B);if(Math.abs(f-.5)<.01&&Number.isFinite(n.t)){const a=P.c._beatTime(Math.floor(n.B)),b=P.c._beatTime(Math.floor(n.B)+1);const q=(n.t-a)/(b-a);if(q>.3&&q<.8)r.push(q)}}if(r.length>=4){const q=median(r);swing={ratio:r2(q/(1-q)),offbeatAt:r2(q)}}}}catch(e){}
 // timing spread per part (ms), the "pocket" a player sits in
 const spread={};const roles=[...new Set(all.map(x=>x.role))];for(const r of roles){const d=all.filter(x=>x.role===r&&Number.isFinite(x.dt)).map(x=>x.dt);if(d.length>=4)spread[r]={meanMs:r1(mean(d)),sdMs:r1(sd(d))}}
 // pulse: share of beats with something on them
 let covered=0;const beats=Math.floor(P.end);for(let b=0;b<beats;b++)if(all.some(x=>x.B>=b-.01&&x.B<b+.26))covered++;
 // cross-rhythm: a part moving in threes against a duple grid
 const tri=pitched.filter(n=>{const f=mod(n.B*3,1);return(f<.03||f>.97)&&Math.abs(mod(n.B*2,1))>.05&&Math.abs(mod(n.B*2,1)-1)>.05}).length;
 // cross-rhythm: a part repeating a dotted cycle (3 sixteenths or 3 eighths) at least four times running
 const dotted=[];for(const r of new Set(pitched.map(n=>n.role))){const a=pitched.filter(n=>n.role===r).sort((x,y)=>x.B-y.B);let run=0,runs=0;for(let i=1;i<a.length;i++){const io=Math.round((a[i].B-a[i-1].B)*4)/4;run=(io===.75||io===1.5)&&(i<2||Math.round((a[i-1].B-a[i-2].B)*4)/4===io)?run+1:0;if(run>=3){runs++;run=0}}if(runs)dotted.push({role:r,share:runs})}
 const cross=dotted;
 return{syncopationIndex:r2(off/Math.max(1,coreN)),sixteenthShare:r2(sixteenth/Math.max(1,coreN)),anticipations:ant,
  swing,ghostSnareShare:r2(ghost),backbeatShare:r2(back),kickOffbeatShare:r2(kickOff),bassKickLock:r2(lock),
  timingSpread:spread,pulseCoverage:r2(covered/Math.max(1,beats)),tripletOnsets:tri,crossRhythmParts:cross.map(x=>({role:x.role,dottedCycles:x.share})),
  drumHits:Object.fromEntries(['kick','snare','clap','hat','openhat','ride','crash','tom','perc'].map(g=>[g,P.hits.filter(h=>h.g===g).length]).filter(x=>x[1])),
  groove:P.dt.groove||null,grooveLanes:P.dt.grooveLanes||null};
}

/* ---------- form ---------- */
function form(P,M){
 const bars=Math.ceil(P.end/P.bpb),energy=[];
 for(let b=0;b<bars;b++){const a=b*P.bpb,z=a+P.bpb,ns=P.notes.filter(n=>n.B>=a&&n.B<z),hs=P.hits.filter(h=>h.B>=a&&h.B<z),parts=new Set(ns.map(n=>n.role));
  const lanes=new Map();for(const n of ns){const d=Math.min(z,n.B+n.d)-Math.max(a,n.B);lanes.set(n.role,(lanes.get(n.role)||0)+Math.max(0,d)*(n.v||0)**2)}const instrumental=[...lanes.values()].reduce((sum,v)=>sum+Math.sqrt(Math.min(2,v)),0),drum=hs.reduce((sum,h)=>sum+(h.v||0)**2,0);energy.push(r2(instrumental+.30*Math.sqrt(drum)))}
 const secs=P.sections.map(s=>{const a=Math.floor(s.B0/P.bpb),z=Math.max(a+1,Math.ceil(s.B1/P.bpb));return{name:s.k,fromBeat:s.B0,toBeat:s.B1,energy:r2(mean(energy.slice(a,z)))}});
 const peakBar=energy.indexOf(Math.max(...energy)),peakAt=r2((peakBar+.5)/Math.max(1,bars));
 let drop=null;for(let b=1;b<energy.length;b++){const r=energy[b]/Math.max(.2,energy[b-1]);if(r>=1.6&&(!drop||r>drop.ratio))drop={bar:b,ratio:r2(r)}}
 let build=0,run=0;for(let b=1;b<energy.length;b++){run=energy[b]>energy[b-1]+.05?run+1:0;build=Math.max(build,run)}
 // the hook coming back in different sections
 const hookAt=M.hook?.at||[],secOf=B=>P.sections.find(s=>B>=s.B0&&B<s.B1)?.k||null,hookSecs=[...new Set(hookAt.map(secOf).filter(Boolean))];
 // a loop: whole bars repeating note for note across the bed
 const fp=[];for(let b=0;b<bars;b++){const a=b*P.bpb,z=a+P.bpb;fp.push(P.notes.filter(n=>n.B>=a&&n.B<z).map(n=>n.role+':'+n.m+'@'+Math.round((n.B-a)*4)).sort().join(' '))}
 const seen=new Map();for(const f of fp)if(f)seen.set(f,(seen.get(f)||0)+1);const repBars=[...seen.values()].filter(x=>x>1).reduce((s,x)=>s+x,0);
 const lastHit=P.hits.filter(h=>h.g==='crash'||h.g==='kick').at(-1),button=!!(lastHit&&lastHit.B>=P.end-P.bpb*1.5);
 const lift=P.voiceEnd!=null?(()=>{const b=Math.floor(P.voiceEnd/P.bpb);const before=mean(energy.slice(Math.max(0,b-2),b)),after=mean(energy.slice(b,b+2));return before?r2(after/before):null})():null;
 const names=new Set(P.sections.map(s=>String(s.k).replace(/\d+$/,'')));
 const checklist={intro:P.notes.some(n=>n.B<0)||names.has('intro'),contrastingSections:names.size>=2,hookReturnsInTwoSections:hookSecs.length>=2,
  climaxInSecondHalf:peakAt>=.5,liftWhenVoiceEnds:lift!=null&&lift>=1.12,resolvesHome:!!(M.endsHome),buttonEnding:button,notJustALoop:repBars/Math.max(1,bars)<.6};
 return{bars,lengthSeconds:r1(P.end*60/P.bpm),sections:secs,energyByBar:energy,peakAt,build:build,drop,liftAtVoiceEnd:lift,hookSections:hookSecs,
  repeatedBarShare:r2(repBars/Math.max(1,bars)),checklist,fullSongScore:r2(Object.values(checklist).filter(Boolean).length/Object.keys(checklist).length)};
}

/* ---------- arrangement ---------- */
function arrangement(P){
 const roles=[...new Set(P.notes.map(n=>n.role))],out=[];
 for(const r of roles){const a=P.notes.filter(n=>n.role===r),ms=a.map(n=>n.m),id=a[0].r.id,I=insInfo(id);let poly=0;
  const on=new Map();for(const n of a){const k=Math.round(n.B*4);on.set(k,(on.get(k)||0)+1)}for(const v of on.values())poly=Math.max(poly,v);
  out.push({role:r,instrument:I?.[0]||id,id,family:a[0].r.kind||I?.[3]||null,source:I?.[2]||null,synthetic:!!(I&&I[2]==='sy')||FAM_SYN.test(String(a[0].r.kind||'')),
   notes:a.length,low:nm(Math.min(...ms)),high:nm(Math.max(...ms)),medianMidi:median(ms),playableLow:I?.[4]??null,meanVelocity:r2(mean(a.map(n=>n.v||0))),notesPerBeat:r2(a.length/Math.max(1,P.end)),maxSimultaneous:poly})}
 // masking: two parts sounding at once within three semitones
 const overlap=[];for(let i=0;i<roles.length;i++)for(let j=i+1;j<roles.length;j++){const A=P.notes.filter(n=>n.role===roles[i]),B=P.notes.filter(n=>n.role===roles[j]);let both=0,close=0;
  for(const x of A){const y=B.filter(z=>z.B<x.B+x.d&&z.B+z.d>x.B);if(y.length){both++;if(y.some(z=>Math.abs(z.m-x.m)<=3))close++}}if(both>=4)overlap.push({parts:[roles[i],roles[j]],sharedTime:both,withinThreeSemitones:r2(close/both)})}
 overlap.sort((a,b)=>b.withinThreeSemitones-a.withinThreeSemitones);
 // the tune on top
 const acc=P.notes.filter(n=>n.mel!==1&&n.mel!==2&&!/bass|sub/.test(n.role));let over=0;for(const m of P.tune)if(acc.some(a=>a.B<=m.B+.01&&a.B+a.d>m.B+.05&&a.m>m.m))over++;
 // low end: other parts below E3 while the bass plays
 let lowBars=0;const bars=Math.ceil(P.end/P.bpb);for(let b=0;b<bars;b++){const a=b*P.bpb,z=a+P.bpb,low=new Set(P.notes.filter(n=>n.B>=a&&n.B<z&&n.m<52).map(n=>n.role));if(low.size>=3)lowBars++}
 // simultaneous parts over time
 const act=[];for(let B=0;B<P.end;B+=1)act.push(new Set(P.notes.filter(n=>n.B<=B+.01&&n.B+n.d>B).map(n=>n.role)).size);
 const lead=out.find(x=>P.tune[0]&&x.role===P.tune[0].role)||null,shrill=lead?(lead.playableLow!=null&&lead.playableLow>74)||(Number.isFinite(lead.medianMidi)&&lead.medianMidi>76&&WARM.test(String(lead.family||''))):false;
 const syn=out.filter(x=>x.synthetic).length;
 return{parts:out,maskingRisk:overlap.slice(0,8),accompanimentAboveTuneShare:r2(over/Math.max(1,P.tune.length)),crowdedLowEndBars:lowBars,
  simultaneousParts:{mean:r1(mean(act)),max:Math.max(0,...act)},families:[...new Set(out.map(x=>x.family))],synthParts:syn,acousticParts:out.length-syn,
  mixedSynthAndAcoustic:syn>0&&syn<out.length,shrillMelody:shrill,melodyInstrument:lead?.instrument||null};
}

/* ---------- rendered mix ---------- */
function mix(P){
 const m=P.ctx.mix||P.dt.mixBalance||null,chan=P.ctx.chan||P.dt.channels||null,master=P.ctx.master||P.dt.master||null,trace=P.ctx.trace||P.dt.instrumentTrace||null;
 if(!m&&!chan&&!trace)return null;
 // measured stem levels and the targets sit on different scales (the master normalises loudness
 // afterwards), so a shortfall only means something relative to the rest of the band
 const parts={};if(m&&m.lv)for(const k of Object.keys(m.lv)){const lv=m.lv[k],g=m.g?.[k]??0,want=m.want?.[k];parts[k]={measuredDb:r1(lv),gainDb:r1(g),finalDb:r1(lv+g),targetDb:want??null,gap:Number.isFinite(want)?want-(lv+g):null}}
 {const gaps=Object.values(parts).map(v=>v.gap).filter(Number.isFinite),off=median(gaps)??0;for(const v of Object.values(parts)){v.underTargetVsBandDb=Number.isFinite(v.gap)?r1(v.gap-off):null;delete v.gap}}
 const tuneRole=P.tune[0]?.role,others=Object.entries(parts).filter(([k])=>k!==tuneRole&&k!=='drums'&&!/^(bass|sub)/.test(k)).map(([,v])=>v.finalDb).filter(Number.isFinite);
 const prominence=tuneRole&&parts[tuneRole]&&others.length?r1(parts[tuneRole].finalDb-Math.max(...others)):null;
 // rendered per-note level of each part, from the trace
 const rendered={};if(trace&&Array.isArray(trace.events))for(const e of trace.events){const r=e.role;if(!r)continue;const x=rendered[r]||(rendered[r]={notes:0,gain:0,low:1e9,high:-1e9,filter:[]});x.notes++;x.gain+=e.gain||0;x.low=Math.min(x.low,e.requestedPitch);x.high=Math.max(x.high,e.requestedPitch);if(e.filterHz)x.filter.push(e.filterHz)}
 for(const x of Object.values(rendered)){x.meanGainDb=r1(20*Math.log10(Math.max(1e-6,x.gain/Math.max(1,x.notes))));x.lowPassHz=x.filter.length?Math.round(median(x.filter)):null;delete x.gain;delete x.filter}
 const spaces={},pans=[];if(chan)for(const [k,v] of Object.entries(chan)){if(!v||v.kind==='bus')continue;if(v.space)spaces[v.space]=(spaces[v.space]||0)+1;if(Number.isFinite(v.pan))pans.push(v.pan)}
 const sends=chan?Object.values(chan).filter(v=>v&&Number.isFinite(v.verb)).map(v=>v.verb):[];
 const capped=Object.entries(parts).filter(([,v])=>Number.isFinite(v.underTargetVsBandDb)&&v.underTargetVsBandDb>4).map(([k,v])=>({part:k,shortBy:v.underTargetVsBandDb}));
 return{parts,melodyPart:tuneRole||null,melodyProminenceDb:prominence,balanceShortfalls:capped,renderedParts:rendered,
  reverbSpaces:spaces,reverbSendSpread:sends.length?r2(Math.max(...sends)-Math.min(...sends)):null,stereoSpread:pans.length?r2(Math.max(...pans)-Math.min(...pans)):null,
  masterLoudnessTarget:master?.loud??null,masterGlue:master?.glue||null,eqCuts:m?.cut||null};
}

/* ---------- the element vocabulary ---------- */
function elements(P,M,H,R,F,A,X){
 const E={},el=(k,score,evidence,advice)=>{score=clamp(score,0,1);E[k]={present:score>=.34,score:r2(score),evidence,advice:score<.5?advice:null}};
 const t=P.tune,parts=A.parts,find=re=>parts.filter(p=>re.test(p.role));
 // hook / earworm
 const hk=M.hook;el('hook',hk?clamp((hk.returns-1)/4,0,1)*(F.hookSections.length>=2?1:.7):0,{returns:hk?.returns||0,notes:hk?.notes||0,sections:F.hookSections},
  'Write one 2-4 bar hook and state it at least four times: in the intro, answering the read, and in full after the voice. Every other part either is the hook or makes room for it.');
 const ear=(M.contour?.stepShare??0)>=.45&&(M.range?.semitones??99)<=14&&hk&&hk.returns>=3&&((M.contour?.leapShare??0)>0||R.anticipations>0);
 el('earworm',hk?clamp(.25*(hk.returns>=3)+.25*((M.contour?.stepShare??0)>=.45)+.2*((M.range?.semitones??99)<=14)+.15*((M.contour?.leapShare??0)>0)+.15*(R.anticipations>0),0,1):0,
  {stepShare:M.contour?.stepShare??null,range:M.range?.semitones??null,oneSurprise:(M.contour?.leapShare??0)>0||R.anticipations>0,repeats:hk?.returns||0},
  'An earworm is mostly stepwise and inside an octave, repeats, and has exactly one surprise: a leap of a fourth or more, or a note that lands ahead of the beat.');
 // riff and ostinato: repeated bar patterns in a non-melody part
 const barPat=(role)=>{const a=P.notes.filter(n=>n.role===role),m=new Map();for(let b=0;b*P.bpb<P.end;b++){const s=a.filter(n=>n.B>=b*P.bpb&&n.B<(b+1)*P.bpb).map(n=>(n.m-(a[0]?.m||0))+'@'+Math.round((n.B-b*P.bpb)*4)).join(' ');if(s)m.set(s,(m.get(s)||0)+1)}return Math.max(0,...m.values())};
 const riffParts=find(/^(riff|bass|guitar|pulse)/).map(p=>({role:p.role,repeats:barPat(p.role)}));const bestRiff=riffParts.sort((a,b)=>b.repeats-a.repeats)[0];
 el('riff',bestRiff?clamp((bestRiff.repeats-1)/5,0,1):0,{part:bestRiff?.role||null,barRepeats:bestRiff?.repeats||0},'Give the riff part a one- or two-bar figure with a strong rhythm -- rests and an off-beat accent -- and keep it identical every time it plays. A riff is recognised by its rhythm first.');
 let ost=0,ostPart=null;for(const p of parts){const a=P.notes.filter(n=>n.role===p.role).sort((x,y)=>x.B-y.B);let run=1,best=1;for(let b=1;b*P.bpb<P.end;b++){const sig2=bb=>a.filter(n=>n.B>=bb*P.bpb&&n.B<(bb+1)*P.bpb).map(n=>n.m+'@'+Math.round((n.B-bb*P.bpb)*4)).join(' ');const x=sig2(b),y=sig2(b-1);run=x&&x===y?run+1:1;best=Math.max(best,run)}if(best>ost){ost=best;ostPart=p.role}}
 el('ostinato',clamp((ost-1)/5,0,1),{part:ostPart,consecutiveIdenticalBars:ost},'Hold one short pattern unchanged for four or more bars underneath while the other parts move; the stillness is what makes the movement above it felt.');
 const tf=M.motifTransforms||{},tfN=Object.values(tf).reduce((s,x)=>s+x,0);
 el('motif',clamp(tfN/6,0,1),tf,'Develop the opening four-note cell instead of moving on: repeat it a step higher (sequence), turn it upside down (inversion), and lengthen it at the climax (augmentation).');
 el('lick',clamp(M.runs/4,0,1),{runsAndGraceFigures:M.runs},'Add a short fast figure -- three or four notes inside a beat, mostly stepwise -- leading into the important notes of the tune, and a fill at the ends of phrases.');
 const leit=t.length?new Set(P.notes.filter(n=>n.mel===1).map(n=>n.role)).size:0,leitScore=hk?clamp(.4*(F.hookSections.length>=2)+.3*(leit>=2)+.3*((tf.transposed||0)+(tf.inverted||0)+(tf.augmented||0)>0),0,1):0;
 el('leitmotif',leitScore,{hookSections:F.hookSections,tunePlayers:leit},'Let the hook come back changed by context: a second instrument takes it, it returns in another register or in augmentation in the lift. That return is what makes a theme feel like a character.');
 // groove, pocket, pulse, syncopation, breakbeat, polyrhythm
 const grooveScore=clamp(.35*((R.bassKickLock??0)>=.5)+.25*((R.syncopationIndex??0)>=.2)+.2*((R.pulseCoverage??0)>=.85)+.2*(P.hits.length>0),0,1);
 el('groove',grooveScore,{bassKickLock:R.bassKickLock,syncopation:R.syncopationIndex,pulse:R.pulseCoverage,drums:P.hits.length},'Lock the bass to the kick, put one syncopated push in every bar, and keep something on every beat.');
 const sdMs=Object.values(R.timingSpread).map(x=>x.sdMs).filter(Number.isFinite),pocketScore=clamp(.6*((R.bassKickLock??0))+.4*(sdMs.length?clamp(1-(median(sdMs)-8)/30,0,1):.5),0,1);
 el('pocket',pocketScore,{bassKickLock:R.bassKickLock,timingSpreadMs:median(sdMs)},'A pocket is the rhythm section agreeing: bass notes on the kick, the snare consistently a hair late, hats consistently a hair early -- the same every bar, not random.');
 el('pulse',R.pulseCoverage??0,{beatsCovered:R.pulseCoverage},'Something should mark every beat -- a hat, a shaker, a pulsing keyboard -- so the listener never loses the time while the voice talks.');
 el('syncopation',clamp((R.syncopationIndex??0)/.25,0,1),{offbeatShare:R.syncopationIndex,sixteenthShare:R.sixteenthShare,anticipations:R.anticipations},'Move a few strong notes ahead of the beat (an eighth early, tied over) in the bass and the hook. Syncopation is what makes a part feel played rather than programmed.');
 el('breakbeat',P.hits.length?clamp(.4*((R.ghostSnareShare??0)>=.15)+.35*((R.kickOffbeatShare??0)>=.2)+.25*((R.backbeatShare??1)<.95),0,1):0,{ghostSnares:R.ghostSnareShare,kickOffbeat:R.kickOffbeatShare,backbeat:R.backbeatShare},'For funk, soul and hip-hop: quiet ghost notes on the snare between the backbeats and a kick on an off-beat sixteenth -- the shape of the Funky Drummer family.');
 el('polyrhythm',clamp(R.crossRhythmParts.reduce((s,x)=>s+x.dottedCycles,0)/3+R.tripletOnsets/40,0,1),{crossRhythmParts:R.crossRhythmParts,tripletOnsets:R.tripletOnsets},'One part phrasing in threes -- dotted-eighth or dotted-quarter repeats -- against the duple drums gives forward motion without adding notes.');
 // drop, bassline, sub-bass, walkdown
 el('drop',F.drop?clamp((F.drop.ratio-1.3)/1.2,0,1):0,F.drop||{},'Take the kick and bass out for the bar before the lift, then bring everything back on the downbeat. The silence is what makes the arrival hit.');
 const bassN=P.notes.filter(n=>/bass/.test(n.role)).sort((a,b)=>a.B-b.B);let bsteps=0,broots=0;for(let i=1;i<bassN.length;i++){const s=Math.abs(bassN[i].m-bassN[i-1].m);if(s>=1&&s<=2)bsteps++}
 for(const b of bassN){const ch=P.chordAt(b.B);if(ch&&mod(b.m,12)===mod(ch.root??ch.pcs[0],12))broots++}
 const rootShare=bassN.length?broots/bassN.length:0;
 el('bassline',bassN.length?clamp(.35*(rootShare>=.4)+.35*clamp(bsteps/Math.max(1,bassN.length)/.3,0,1)+.3*((R.bassKickLock??0)>=.4),0,1):0,{notes:bassN.length,rootShare:r2(rootShare),approachSteps:bsteps},'Roots on the downbeats, then walk: step or half-step into the next chord\'s root. A memorable bassline also has its own rhythm -- one syncopation per bar.');
 const sub=P.notes.filter(n=>n.m<40).length;el('subBass',clamp(sub/16,0,1),{notesBelowE2:sub},'Electronic, hip-hop and cinematic beds want a sustained sub (below E2) under the kick; acoustic styles do not -- leave it out there.');
 let walk=0;for(const role of new Set(P.notes.map(n=>n.role))){const a=P.notes.filter(n=>n.role===role).sort((x,y)=>x.B-y.B);let run=0;for(let i=1;i<a.length;i++){const s=a[i-1].m-a[i].m;run=s>=1&&s<=2&&a[i].B-a[i-1].B<=1.01?run+1:0;if(run>=3){walk++;run=0}}}
 el('walkdown',clamp(walk/2,0,1),{descendingStepwiseRuns:walk},'At a section change, walk the bass (or the whole band) down three or four scale steps into the new chord. It is the classic signal that something is arriving.');
 // vamp, loop
 const syms=H.chords||[];let vampBars=0;{let run=1;for(let i=1;i<syms.length;i++){run=syms[i]===syms[i-1]||(i>1&&syms[i]===syms[i-2])?run+1:1;vampBars=Math.max(vampBars,run)}}
 el('vamp',clamp((vampBars-2)/4,0,1),{chordsRepeatingInPlace:vampBars},'Under the read, one or two chords repeating (a vamp) leaves the most room for the voice; save the chord movement for after it.');
 el('loop',clamp(F.repeatedBarShare/.5,0,1),{repeatedBarShare:F.repeatedBarShare},F.repeatedBarShare>.6?'Too much of this bed is the same bar again: change the drums, the voicing or the octave every four or eight bars.':'A clear loop under the voice is good; vary it every four or eight bars so it never feels stuck.');
 // stab, arpeggio, swell, texture
 let stabs=0;{const g=new Map();for(const n of P.notes){if(n.d>.3||/bass/.test(n.role))continue;const k=n.role+'|'+Math.round(n.B*4);g.set(k,(g.get(k)||0)+1)}for(const v of g.values())if(v>=3)stabs++}
 el('stab',clamp(stabs/8,0,1),{shortChordHits:stabs},'Short chord hits on the off-beats (brass, organ or synth) are punctuation: use them to answer the hook, never on top of the voice.');
 let arp=0;for(const role of new Set(P.notes.map(n=>n.role))){const a=P.notes.filter(n=>n.role===role).sort((x,y)=>x.B-y.B);let run=0;for(let i=1;i<a.length;i++){const ch=P.chordAt(a[i].B),inC=ch&&ch.pcs.includes(mod(a[i].m,12))&&ch.pcs.includes(mod(a[i-1].m,12));run=inC&&a[i].m!==a[i-1].m&&a[i].B-a[i-1].B<=.51?run+1:0;if(run>=3){arp++;run=0}}}
 el('arpeggio',clamp(arp/6,0,1),{brokenChordRuns:arp},'Broken chords -- the chord tones one at a time, in even eighths or sixteenths -- give motion under a still melody without thickening it.');
 const sw=P.notes.filter(n=>n.d>=2&&(Array.isArray(n.pressure?.points)?n.pressure.points.at(-1)>n.pressure.points[0]+.1||Math.max(...n.pressure.points)>n.pressure.points[0]+.15:false)).length;
 el('swell',clamp(sw/4,0,1),{risingHeldNotes:sw},'A pad or string chord that grows over two bars into the lift is the cheapest build there is.');
 const texScore=clamp(.4*clamp((A.simultaneousParts.mean||0)/3,0,1)+.3*clamp(A.families.length/4,0,1)+.3*(1-clamp((A.maskingRisk[0]?.withinThreeSemitones||0)-.3,0,1)),0,1);
 el('texture',texScore,{meanSimultaneousParts:A.simultaneousParts.mean,families:A.families,worstMasking:A.maskingRisk[0]||null},'Give every part its own register and its own rhythm. Three or four parts that never sit on the same notes sound bigger than eight that do.');
 return E;
}

/* ---------- advice, in priority order ---------- */
function advise(P,M,H,R,F,A,X,E){
 const a=[],add=(priority,area,issue,fix)=>a.push({priority,area,issue,fix});
 if(!M.present)add(1,'melody','There is almost no tune ('+M.notes+' melody notes).','Every bed needs a melody someone could hum. State the hook in the intro, answer the read in its pauses, and play it in full after the voice.');
 if(X&&Number.isFinite(X.melodyProminenceDb)&&X.melodyProminenceDb<-1)add(1,'mix','The melody is '+(-X.melodyProminenceDb)+' dB under the loudest accompanying part.','Bring the tune up or the competing part down until the tune is the loudest pitched part after the voice ends; carve the competing part\'s EQ where the tune sits.');
 if(X&&X.balanceShortfalls.length)for(const s of X.balanceShortfalls.slice(0,3))add(2,'mix',s.part+' sits '+s.shortBy+' dB further under its level target than the rest of the band: the balancer hit its limit.','The part is too quiet at the source; play it with more force, put it in a better register, or give it to an instrument that speaks there.');
 if(A.accompanimentAboveTuneShare>.3)add(1,'arrangement','Accompaniment rings above the tune on '+Math.round(A.accompanimentAboveTuneShare*100)+'% of melody notes.','Voice the chords below the melody; a tune with chords over it is buried at any level.');
 if(A.shrillMelody)add(1,'arrangement','The melody is on '+(A.melodyInstrument||'an instrument')+' in a shrill register.','Write the tune lower, in the instrument\'s singing range, or give it to an instrument that can play it there; do not just turn it down.');
 if(Number.isFinite(M.range?.topMidi)&&M.range.topMidi>81)add(2,'melody','The tune climbs to '+M.range.high+'.','Keep melodies under the read below about A5; save the top notes for one climax after the voice.');
 if(H.tuneHarmonizedShare!=null&&H.tuneHarmonizedShare>.65&&A.accompanimentAboveTuneShare>.2)add(2,'harmony','Dense melody harmonization obscures the foreground.','Use independent accompaniment and reserve additional melodic harmony for selected arrivals.');
 if(H.harmonyAboveTuneShare!=null&&H.harmonyAboveTuneShare>.15)add(2,'harmony','Harmony sits above the tune '+Math.round(H.harmonyAboveTuneShare*100)+'% of the time.','Harmony lines go under the melody.');
 if(H.clashShare>.08)add(2,'harmony','Parts clash by a semitone or tritone on '+Math.round(H.clashShare*100)+'% of simultaneous pairs.','Find the sustained notes that rub against the chord and move them to the nearest chord tone.');
 if(H.endsOnTonic===false||M.tuneEndsHome===false)add(2,'form','The bed does not end at home.','Close on the tonic chord with the tune on a chord tone (ideally the root): a cadence, then a button.');
 if(!F.checklist.liftWhenVoiceEnds&&P.voiceEnd!=null)add(1,'form','Nothing lifts when the voice ends'+(F.liftAtVoiceEnd!=null?' (energy x'+F.liftAtVoiceEnd+')':'')+'.','When the read ends, add the drums or bass, raise the tune an octave or into harmony, and open the chords: that moment is the bed\'s chorus.');
 if(!F.checklist.climaxInSecondHalf)add(3,'form','The energy peaks early (at '+Math.round(F.peakAt*100)+'% of the bed).','Build toward the end: the biggest moment belongs after the voice.');
 if(!F.checklist.notJustALoop)add(2,'form',Math.round(F.repeatedBarShare*100)+'% of bars repeat note for note.','Change something every four or eight bars -- a fill, a new voicing, a part dropping out -- so it develops instead of looping.');
 if(!F.checklist.hookReturnsInTwoSections&&!(P.dt.songReview?.recurrence>=.65&&P.dt.songReview?.sections>=2))add(2,'melody','The hook does not return in a second section.','Bring the hook back after the voice, changed: another instrument, a new harmony under it, or an octave up.');
 if(A.maskingRisk[0]&&A.maskingRisk[0].withinThreeSemitones>.4)add(2,'arrangement',A.maskingRisk[0].parts.join(' and ')+' play within three semitones of each other '+Math.round(A.maskingRisk[0].withinThreeSemitones*100)+'% of the time.','Move one of them an octave away or give it a different rhythm; parts that share notes and time cancel each other.');
 if(A.crowdedLowEndBars>2)add(3,'mix',A.crowdedLowEndBars+' bars have three or more parts below E3.','Only the bass and kick own the low end; high-pass everything else around 150-250 Hz.');
 if(A.mixedSynthAndAcoustic&&A.synthParts<=1&&A.acousticParts>=3)add(3,'arrangement','One synth part among acoustic instruments.','Either commit to the hybrid (two or more synth layers) or replace the lone synth with an acoustic part of the same role.');
 if(X&&Object.keys(X.reverbSpaces||{}).length>=3)add(2,'mix','Parts sit in '+Object.keys(X.reverbSpaces).length+' different reverb spaces.','Send every part to one shared room at different amounts so the band sounds recorded in one place.');
 if(Number.isFinite(R.bassKickLock)&&R.bassKickLock<.35&&P.hits.length)add(2,'rhythm','The bass lands with the kick only '+Math.round(R.bassKickLock*100)+'% of the time.','Put bass notes on the kick hits; it is the single biggest thing that makes a rhythm section feel like one band.');
 if((R.syncopationIndex??0)<.12&&P.hits.length)add(3,'rhythm','Almost everything lands on the beat.','Push a few notes in the bass and the hook an eighth early, tied over the beat.');
 for(const [k,v] of Object.entries(E))if(v.advice&&!a.some(x=>x.area==='element:'+k))add(4,'element:'+k,k+' is weak (score '+v.score+').',v.advice);
 return a.sort((x,y)=>x.priority-y.priority);
}

function scores(M,H,R,F,A,X,E){
 const s={};
 s.melody=Math.round(100*clamp(.25*(M.present?1:0)+.2*(E.hook?.score||0)+.15*(E.earworm?.score||0)+.15*(E.motif?.score||0)+.15*clamp(M.chordTonesOnStrongBeats??0,0,1)+.1*(A.shrillMelody?0:1),0,1));
 s.harmony=Math.round(100*clamp(.60*(1-clamp((H.clashShare||0)/.15,0,1))+.10*(H.endsOnTonic?1:.6)+.30*(1-clamp(H.harmonyAboveTuneShare??0,0,1)),0,1));
 s.rhythm=Math.round(100*clamp(.65*(E.pocket?.score||0)+.20*(E.pulse?.score||0)+.15*(1-Math.max(0,(R.syncopationIndex??0)-.55)),0,1));
 s.form=Math.round(100*clamp(F.fullSongScore||0,0,1));
 s.arrangement=Math.round(100*clamp(.35*(1-clamp(A.accompanimentAboveTuneShare,0,1))+.25*(E.texture?.score||0)+.2*(1-clamp((A.maskingRisk[0]?.withinThreeSemitones||0),0,1))+.2*(A.shrillMelody?0:1),0,1));
 if(X&&Number.isFinite(X.melodyProminenceDb))s.mix=Math.round(100*clamp(.55*clamp((X.melodyProminenceDb+6)/9,0,1)+.25*(1-clamp(X.balanceShortfalls.length/3,0,1))+.20*(Object.keys(X.reverbSpaces||{}).length<=2?1:.4),0,1));else s.mix=null;
 const w={melody:.25,harmony:.10,rhythm:.10,form:.20,arrangement:.25,mix:.10};let num=0,den=0;for(const [k,v] of Object.entries(s)){if(!Number.isFinite(v))continue;num+=v*(w[k]||.1);den+=w[k]||.1}
 s.overall=Math.round(num/Math.max(1e-9,den));return s;
}

function report(c,ctx={}){
 const P=prep(c,ctx),M=melody(P),H=harmony(P,M);M.endsHome=!!(H.endsOnTonic&&H.tuneEndsHome!==false);
 const R=rhythm(P),F=form(P,M),A=arrangement(P),X=mix(P),E=elements(P,M,H,R,F,A,X),advice=advise(P,M,H,R,F,A,X,E),S=scores(M,H,R,F,A,X,E);
 const present=Object.entries(E).filter(([,v])=>v.present).map(([k])=>k),missing=Object.entries(E).filter(([,v])=>!v.present).map(([k])=>k);
 return{version:VERSION,scores:S,summary:{overall:S.overall,present,missing,topFixes:advice.slice(0,5).map(x=>x.fix)},
  key:(c.meta&&c.meta.key)||null,bpm:P.bpm,beats:r1(P.end),voiceEndsAtBeat:r1(P.voiceEnd),
  elements:E,melody:M,harmony:H,rhythm:R,form:F,arrangement:A,mix:X,advice};
}
/* Across a ratings export: what the rated beds have in common, and what separates the ones
   that were rated well from the ones that were not. Plain averages and counts; no model. */
function overview(beds){
 const rated=(beds||[]).filter(b=>b&&b.musicianship&&!b.musicianship.error&&b.stars>0);if(!rated.length)return null;
 const groups={low:rated.filter(b=>b.stars<=2),intermediate:rated.filter(b=>b.stars===3),high:rated.filter(b=>b.stars>=4)},avg=(arr,f)=>{const v=arr.map(f).filter(Number.isFinite);return v.length?r2(mean(v)):null};
 const keys=Object.keys(rated[0].musicianship.scores||{}),els=Object.keys(rated[0].musicianship.elements||{});
 const scoresBy=g=>Object.fromEntries(keys.map(k=>[k,avg(groups[g],b=>b.musicianship.scores[k])]));
 const elementsBy=Object.fromEntries(els.map(k=>[k,{all:avg(rated,b=>b.musicianship.elements[k]?.score),low:avg(groups.low,b=>b.musicianship.elements[k]?.score),intermediate:avg(groups.intermediate,b=>b.musicianship.elements[k]?.score),high:avg(groups.high,b=>b.musicianship.elements[k]?.score),presentIn:rated.filter(b=>b.musicianship.elements[k]?.present).length}]));
 const issues=new Map();for(const b of rated)for(const a of b.musicianship.advice||[]){const k=a.area+': '+a.issue.replace(/[\d.]+%?/g,'#');const e=issues.get(k)||{area:a.area,issue:k.slice(a.area.length+2),fix:a.fix,priority:a.priority,beds:0,stars:[]};e.beds++;e.stars.push(b.stars);issues.set(k,e)}
 const common=[...issues.values()].map(e=>({...e,meanStars:r2(mean(e.stars)),stars:undefined})).sort((a,b)=>a.priority-b.priority||b.beds-a.beds).slice(0,25);
 const gap=els.map(k=>({element:k,highMinusLow:elementsBy[k].high!=null&&elementsBy[k].low!=null?r2(elementsBy[k].high-elementsBy[k].low):null})).filter(x=>x.highMinusLow!=null).sort((a,b)=>b.highMinusLow-a.highMinusLow);
 return{version:VERSION,beds:rated.length,lowRated:groups.low.length,intermediateRated:groups.intermediate.length,highRated:groups.high.length,unacceptableRated:groups.low.length+groups.intermediate.length,meanScores:{all:Object.fromEntries(keys.map(k=>[k,avg(rated,b=>b.musicianship.scores[k])])),low:scoresBy('low'),intermediate:scoresBy('intermediate'),high:scoresBy('high')},
  elements:elementsBy,elementsThatSeparateGoodFromBad:gap.slice(0,8),mostCommonProblems:common,
  note:'Averages over this export only. A gap between high- and low-rated beds is a lead to listen for, not proof of cause.'};
}
root.PBCMusicianship={version:VERSION,report,overview};
})(typeof window==='object'?window:globalThis);
