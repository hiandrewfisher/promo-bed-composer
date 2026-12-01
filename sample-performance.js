/* Sample-preserving expressive DSP: no replacement instruments, no generated audio source.
   Analyze the actual decoded recording; reuse that recording for every processed note. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),cache=new WeakMap();
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return(h>>>0)/4294967296};
const FAMILIES={
 cello:[.30,.30,.38,2.0],violin:[.30,.33,.40,2.4],erhu:[.34,.31,.45,2.5],bow:[.26,.25,.35,1.8],solo:[.25,.25,.35,1.8],ens:[.16,.18,.22,.8],
 harmonica:[.43,.37,.49,2.2],sax:[.39,.40,.42,2.4],clarinet:[.20,.20,.31,1.1],oboe:[.23,.26,.36,1.4],bassoon:[.22,.24,.32,1.3],flute:[.26,.28,.45,1.7],recorder:[.18,.23,.31,1.1],reed:[.28,.32,.35,1.8],pipe:[.22,.24,.36,1.3],horn:[.26,.36,.39,1.6],trumpet:[.35,.43,.38,2],trombone:[.34,.36,.37,2],brass:[.31,.36,.37,1.8],voice:[.25,.23,.42,1.5],
 acguitar:[.10,.30,.10,0],elguitar:[.10,.29,.16,.8],guitar:[.10,.25,.12,.6],piano:[.04,.23,.06,0],epiano:[.04,.20,.09,0],harp:[.05,.22,.07,0],pluck:[.06,.25,.09,0],pizz:[.07,.24,.10,0],bassU:[.10,.24,.12,.5],bassE:[.10,.22,.10,.5],ebass:[.10,.22,.10,.5],stac:[.08,.18,.08,0],ss:[.25,.25,.35,1.8],rd:[.28,.32,.35,1.8],tb:[.31,.36,.37,1.8],mallet:[.04,.20,.06,0],vibes:[.08,.19,.10,0],organ:[.12,.12,.15,0],acoustic:[.10,.30,.10,0],electric:[.10,.29,.16,.8],steel:[.22,.35,.28,1.4],flugelhorn:[.35,.43,.38,2],bassclarinet:[.20,.20,.31,1.1],englishhorn:[.23,.26,.36,1.4],oboe:[.23,.26,.36,1.4],bassoon:[.22,.24,.32,1.3],flute:[.26,.28,.45,1.7],recorder:[.18,.23,.31,1.1],viola:[.30,.33,.40,2.4],bowedvibes:[.08,.19,.10,0],vibraphone:[.08,.19,.10,0],harp:[.05,.22,.07,0],feltpiano:[.04,.23,.06,0],epiano:[.04,.20,.09,0],upright:[.10,.24,.12,.5],voice:[.25,.23,.42,1.5]
};
function analyze(buffer){
 if(cache.has(buffer))return cache.get(buffer);
 const sr=buffer.sampleRate,N=buffer.length,channels=Array.from({length:Math.min(2,buffer.numberOfChannels)},(_,i)=>buffer.getChannelData(i)),frame=Math.max(32,Math.round(sr*.012)),rms=[];let peak=0;
 for(let i=0;i<N;i+=frame){let sum=0,n=0;for(const a of channels)for(let j=i;j<Math.min(N,i+frame);j+=4){const x=a[j];sum+=x*x;n++;peak=Math.max(peak,Math.abs(x))}rms.push(Math.sqrt(sum/Math.max(1,n)))}
 const max=Math.max(1e-8,...rms),active=rms.findIndex(x=>x>max*.12),attack=rms.findIndex((x,i)=>i>=Math.max(0,active)&&x>=max*.55),bodyEnd=rms.findLastIndex(x=>x>=max*.13);
 const p={attack:Math.max(0,attack)*frame/sr,first:Math.max(0,active)*frame/sr,bodyEnd:Math.min(N/sr,(bodyEnd+1)*frame/sr),rms:Math.sqrt(rms.reduce((s,x)=>s+x*x,0)/Math.max(1,rms.length)),peak,loop:null};
 // Match phase, level and slope across a stereo loop seam, avoiding attack and release.
 const lo=Math.max(p.attack+.03,p.first+.025,N/sr*.16),hi=Math.min(p.bodyEnd-.016,N/sr*.88),span=hi-lo;
 if(span>=.10){
  const W=Math.max(12,Math.min(96,Math.round(sr*.0017))),hop=Math.max(1,Math.round(sr*.0007));let best=null;
  const begins=Array.from({length:9},(_,i)=>Math.round((lo+span*.25*i/8)*sr));
  const ends=Array.from({length:15},(_,i)=>Math.round((hi-span*.28*i/14)*sr));
  for(const a of begins)for(const z0 of ends)for(let off=-3;off<=3;off++){const z=z0+off*hop;if(z-a<sr*.085||a<W||z+W>=N)continue;let dot=0,aa=0,bb=0,slope=0;
    for(const ch of channels)for(let j=-W;j<W;j+=3){const x=ch[a+j],y=ch[z+j];dot+=x*y;aa+=x*x;bb+=y*y;slope+=Math.abs((ch[a+j+1]-x)-(ch[z+j+1]-y))}
    const corr=dot/Math.sqrt(Math.max(1e-15,aa*bb)),level=Math.abs(Math.log((aa+1e-9)/(bb+1e-9))),edge=channels.reduce((v,ch)=>v+Math.abs(ch[a]-ch[z]),0),score=corr-.10*level-.12*edge/Math.max(.03,max)-.001*slope;
    if(!best||score>best.score)best={start:a/sr,end:z/sr,score,corr};
  }
  if(best&&best.corr>.45&&best.end>best.start+.08)p.loop=best;
 }
 cache.set(buffer,p);return p;
}
function plan(n,buffer,emotion,seed){
 const model=n.pressure?.model||n.r.kind,f=FAMILIES[model]||FAMILIES[n.r.kind];if(!f||n.r.fx)return null;
 const a=analyze(buffer),strength=clamp(emotion/5,0,1),pressure=n.pressure?.points||[1,1,1,1],force=clamp(n.pressure?.force??n.v,.05,1),phase=hash(seed+'|'+n.r.id+'|'+n.r.name+'|'+n.B+'|'+n.m)*Math.PI*2;
 return{model,a,f,strength,pressure,force,phase,sustained:f[2]>.20,connected:!!n.pressure?.connected,following:!!n.pressure?.following,recordedVibrato:!!n.recVib};
}
function timbre(p,q){q=clamp(q,0,1);const i=Math.min(2,Math.floor(q*3)),u=smooth(q*3-i),pressure=p.pressure[i]*(1-u)+p.pressure[i+1]*u;const arc=Math.sin(Math.PI*q),noise=p.sustained?.018*Math.sin(p.phase+q*5.2):0;return clamp(1+p.f[1]*(pressure-1)*(.45+.35*p.strength)+p.f[0]*(p.force-.5)*.35+p.f[2]*p.strength*(arc-.5)*.18+noise*p.strength,.78,1.19)}
function detune(p,q){const drift=p.f[3]*p.strength*(.55*Math.sin(p.phase+q*4.1)+.25*Math.sin(p.phase*.67+q*8.7));return clamp(drift,-3,3)}
function automateFilter(param,p,start,dur,base){if(!p||!(dur>.09)||!Number.isFinite(base))return false;const N=Math.min(24,Math.max(5,Math.ceil(dur*15))),curve=Array.from({length:N},(_,i)=>clamp(base*timbre(p,i/(N-1)),350,20000));param.cancelScheduledValues(start);param.setValueAtTime(curve[0],start);for(let i=1;i<N;i++)param.linearRampToValueAtTime(curve[i],start+dur*i/(N-1));return true}
function automatePitch(param,p,start,dur,base){if(!p||!p.sustained||p.recordedVibrato||!(dur>.28)||!p.f[3])return false;const N=Math.min(18,Math.max(5,Math.ceil(dur*9)));param.setValueAtTime(base+detune(p,0),start);for(let i=1;i<N;i++)param.linearRampToValueAtTime(base+detune(p,i/(N-1)),start+dur*i/(N-1));return true}
function loop(source,p,buffer){const z=p?.a.loop;if(!z||z.end>=buffer.duration||z.start<0||z.end<=z.start+.08)return false;source.loop=true;source.loopStart=z.start;source.loopEnd=z.end;return true}
function layerWeights(q,correlation=.35){q=clamp(q,0,1);const a=Math.cos(q*Math.PI/2),b=Math.sin(q*Math.PI/2),norm=Math.sqrt(1+2*clamp(correlation,0,1)*a*b);return[a/norm,b/norm]}
function crossfade(a,b,start,end){if(end<=start)return;for(let i=0;i<=10;i++){const q=i/10,[x,y]=layerWeights(q),t=start+(end-start)*q;if(i===0){a.setValueAtTime(x,t);b.setValueAtTime(y,t)}else{a.linearRampToValueAtTime(x,t);b.linearRampToValueAtTime(y,t)}}}

// Fixed release policy from the 24-bed v185 listening audit. Whole-bed evidence
// identifies risky exposed families, not a proven ranking of individual banks.
// No local ratings, imports, or learned star predictors are consulted.
const AUDIT=Object.freeze({version:'v189',beds:32,belowFour:32,stars:[16,10,6,0,0],primarySources:15673,recordedTransitions:9,recordedLayerCrossfades:0,interpretation:'whole-bed listening labels; not isolated instrument ratings'});
// growly_clean: 'sounds like a pig snorting' and drawn for 9 of 40 basses (v202 export); black_twang:
// 12 of 40 keys parts at 1.4 stars; black_stac: 1.4 stars on 5 riffs, 1.23 over 13 beds earlier.
const heldBack=new Set(['cp80','eguitar','splendid','green_twang','shiny_el','fmclav','kawai_legacy','pianet','sneaky','wurli','growly_clean','black_twang','black_stac']);const caution=new Set(['felt','babyblue','renorgfull','darkblack_warm','vc_organ_8inch','pasta_lin','darkblack_stac','meat_pizz','steel','emily','steinway','vc_sec_spic']);function automatic(id){return !heldBack.has(id)}
const exposed=new Set(['sax','brass','flute','woodwind','harmonica','strsolo','voice','bowbass']);
function cast(id,family,role,source){const solo=/^(lead|riff|counter|color)$/.test(role),prior=heldBack.has(id)?.04:caution.has(id)?.32:['osiris','strings','vibes_bow'].includes(id)?1.3:1;return prior*(solo&&exposed.has(family)&&source!=='sy'?.55:1)}
function risk(c,family){const a=(c.notes||[]).filter(n=>!n.skip&&!n.r.fx),roles=new Map();for(const n of a){const k=n.r.name,v=roles.get(k)||{id:n.r.id,role:k,weight:0};v.weight+=Math.min(2,n.dur||0)*(n.v||0);roles.set(k,v)}let total=0,pen=0;for(const v of roles.values()){const w=v.weight*(/^(lead|riff|counter|color)$/.test(v.role)?3:1);total+=w;pen+=w*(exposed.has(family(v.id))?.48:0)}return total?pen/total:0}
function naturalAttack(p,att,rate,connected){if(!p)return att;const recorded=p.a.attack/Math.max(.01,rate);return clamp(connected?Math.min(.018,att*.4):Math.min(att,.006+.35*Math.max(0,att-recorded)),.002,.045)}
function offset(p,buffer,rate,dur){if(!p?.connected||!p.sustained||dur<.09)return 0;const t=Math.min(.075,Math.max(p.a.first,p.a.attack*.65));return clamp(t,0,Math.max(0,Math.min(buffer.duration-.09,buffer.duration-dur*rate*.4)))}
function layerSchedule(n,primary,alternate){if(!alternate||!primary||n.r.fx)return null;const model=n.pressure?.model||n.r.kind,f=FAMILIES[model]||FAMILIES[n.r.kind];if(!f||f[2]<.20||n.dur<.20)return null;const pts=n.pressure?.points||[1,1,1,1],first=pts[0],peak=Math.max(...pts),last=pts[3],rise=peak-first,fall=peak-last;if(Math.max(rise,fall)<.12)return null;return {rise:rise>=fall,first,peak,last}}
function releasePlan(p,duration,available){if(!p||p.sustained)return null;return {hold:Math.min(available,duration),tail:Math.min(.18,Math.max(.025,available-duration))}}
function rehearse(notes,family,INS,L){
 const report={duplicateRemoved:0,retriggerTrimmed:0,monophonicTrimmed:0,impossibleChordRemoved:0,rangeErrors:0},groups=new Map(),remove=new Set();
 for(const n of notes){if(n.skip||n.r.fx)continue;const a=groups.get(n.r.name)||[];a.push(n);groups.set(n.r.name,a)}
 const priority=n=>10*!!n.opening+4*!!n.mel+2*!!n.focus+(n.v||0)-3*!!(n.uni||n.sym||n.halo);
 for(const a of groups.values()){
  a.sort((x,y)=>x.t-y.t||priority(y)-priority(x));const f=family(a[0].r.id),mono=exposed.has(f)||['upright','ebass','synbass','sub'].includes(f),guitar=['acguitar','eguitar'].includes(f),active=[],same=new Map();let prev=null;
  for(const n of a){if(remove.has(n))continue;const I=INS[n.r.id];if(!Number.isFinite(n.m)||!I||n.m<I[4]||n.m>I[5])report.rangeErrors++;
   const old=same.get(n.m);if(old&&!remove.has(old)){const gap=n.t-old.t;if(gap<.014){remove.add(n);report.duplicateRemoved++;continue}if(old.t+old.dur>n.t){old.dur=Math.max(.009,gap-.003);old.cut=Math.min(old.cut??Infinity,n.t);report.retriggerTrimmed++}}
   if(mono&&prev&&!remove.has(prev)&&prev.t+prev.dur>n.t+.018){const gap=n.t-prev.t;if(gap<.025){if(priority(n)>priority(prev)){remove.add(prev)}else{remove.add(n);report.duplicateRemoved++;continue}}else{prev.dur=Math.max(.012,gap+.012);prev.cut=Math.min(prev.cut??Infinity,n.t+.012);report.monophonicTrimmed++}}
   if(guitar){for(let i=active.length-1;i>=0;i--)if(remove.has(active[i])||active[i].t+active[i].dur<=n.t+.01)active.splice(i,1);if(active.length>=6){remove.add(n);report.impossibleChordRemoved++;continue}active.push(n)}
   if(n.t+n.dur>L)n.dur=Math.max(.01,L-n.t);same.set(n.m,n);prev=n;
  }
 }
 for(let i=notes.length-1;i>=0;i--)if(remove.has(notes[i]))notes.splice(i,1);return report
}


// Native recorded attack and decay are the source of articulation. Do not
// re-envelope a piano or pluck as though it were a synthetic sustain.
function envelope(p,dur,att,rel){if(!p)return null;const d=Math.max(.012,dur),a=Math.max(.001,Math.min(att,d*.55)),tail=Math.max(.008,rel),pts=p.pressure;
 if(!p.sustained)return [[0,0],[a,1],[Math.max(a+.001,d*.65),.98],[d,1],[d+tail,0]].filter((x,i,z)=>!i||x[0]>z[i-1][0]);
 const w=.30+.38*p.strength,q=[0,.22,.58,1],v=q.map((_,i)=>clamp(1+w*(pts[i]-1),.55,1.25));return [[0,0],[a,v[0]],[a+(d-a)*.28,v[1]],[a+(d-a)*.66,v[2]],[d,v[3]],[d+tail,0]]
}
function layerPlan(primary,alternate,primaryRate,altRate,lo,hi,stopAt){if(!primary||!alternate||hi<=lo+.012)return null;const info=analyze(alternate),body=Math.max(info.first,Math.min(info.attack+.018,alternate.duration*.3)),remain=(alternate.duration-body)/altRate;const needsLoop=stopAt-lo>remain-.015;if(needsLoop&&!info.loop)return null;if(needsLoop&&body>=info.loop.end)return null;const original=analyze(primary),ratio=clamp(original.rms/Math.max(.00001,info.rms),.65,1.5);return{body,needsLoop,loop:info.loop,ratio}}
function layerTransition(a,b,lo,hi,ratio=1){for(let i=0;i<=10;i++){const q=i/10,[x,y]=layerWeights(q),t=lo+(hi-lo)*q;if(i===0){a.setValueAtTime(x,t);b.setValueAtTime(y*ratio,t)}else{a.linearRampToValueAtTime(x,t);b.linearRampToValueAtTime(y*ratio,t)}}}


// Retain musical phrasing while limiting incessant repeated strikes in support roles.
// No additional audio source or substitute is created.
function restraint(notes,hits,bpm,group,enabled=true){
 const report={removedNotes:0,removedHits:0,byRole:{},byHitGroup:{}};if(!enabled)return report;
 const beat=60/Math.max(40,bpm),bin=beat/2,lanes=new Map(),drop=new Set();
 for(const n of notes){if(n.skip||n.r.fx||!/^keys|pulse|pad|color|riff/.test(n.r.name)||n.opening||n.focus||n.mel===1)continue;const k=n.r.name+'|'+Math.floor((n.t+.015)/bin),a=lanes.get(k)||[];a.push(n);lanes.set(k,a)}
 for(const a of lanes.values()){const role=a[0].r.name,cap=/^keys|pad/.test(role)?4: /^pulse/.test(role)?3:2;if(a.length<=cap)continue;
  // Prefer intentional chord attacks and remove quiet ornaments first, then crowded duplicates.
  a.sort((x,y)=>((y.v||0)+.10*Math.min(1,y.dur)-.2*!!(y.fill||y.halo||y.uni))-((x.v||0)+.10*Math.min(1,x.dur)-.2*!!(x.fill||x.halo||x.uni)));
  for(const n of a.slice(cap)){drop.add(n);report.removedNotes++;report.byRole[role]=(report.byRole[role]||0)+1}
 }for(let i=notes.length-1;i>=0;i--)if(drop.has(notes[i]))notes.splice(i,1);
 const hbins=new Map();for(const h of hits){if(h.skip)continue;const g=group[h.n]||'perc';if(g==='fx')continue;const k=g+'|'+Math.floor((h.t+.012)/beat),a=hbins.get(k)||[];a.push(h);hbins.set(k,a)}
 const hd=new Set();for(const a of hbins.values()){const g=group[a[0].n]||'perc',cap=g==='hat'?2:g==='perc'?2:g==='kick'?2:g==='snare'?2:1;if(a.length<=cap)continue;a.sort((x,y)=>y.v-x.v);for(const h of a.slice(cap)){hd.add(h);report.removedHits++;report.byHitGroup[g]=(report.byHitGroup[g]||0)+1}}
 for(let i=hits.length-1;i>=0;i--)if(hd.has(hits[i]))hits.splice(i,1);return report;
}
// Miller-inspired culling: the 11 sectors are arrangement character, never pitch classes.
const palette=Array.from({length:15},(_,i)=>{let r=0;while((r+1)*(r+2)/2<=i)r++;const c=i-r*(r+1)/2;return [c/4,(r-c)/4,(4-r)/4]});
function cull(notes,bpm,seed,enabled=true){
 const report={version:1,removed:0,byRole:{},sectors:11,planes:15};if(!enabled)return report;
 const beat=60/Math.max(40,bpm),step=beat/4,bins=new Map(),removed=new Set(),optional=n=>!n.skip&&!n.r.fx&&!n.opening&&!n.focus&&n.mel!==1&&!/^(lead|bass|sub|riff|drum|kick|snare)/.test(n.r.name)&&!!(n.halo||n.uni||n.sym||n.fill||/^color|counter/.test(n.r.name));
 for(const n of notes){if(n.skip||n.r.fx||!Number.isFinite(n.m)||!Number.isFinite(n.t))continue;const k=Math.floor((n.t+.012)/step),a=bins.get(k)||[];a.push(n);bins.set(k,a)}
 for(const [k,a] of bins){const phrase=Math.floor(k/64),rotate=Math.floor(hash(seed+'|'+phrase)*11),mirror=phrase%2?-1:1,plane=palette[Math.floor(hash(seed+'|plane|'+phrase)*15)],sector=n=>(Math.floor(hash(n.r.name+'|'+n.r.id)*11)*mirror+rotate+22)%11,dist=n=>Math.min(...[0,4,7].map(x=>Math.min(Math.abs(sector(n)-x),11-Math.abs(sector(n)-x)))),score=n=>(n.v||0)+.12*Math.min(1,n.dur||0)-.07*dist(n)+.05*(plane[0]*((n.m-48)/36)+plane[1]*(1-(n.v||0))+plane[2]*Math.min(1,n.dur||0));
 const kept=a.filter(n=>!optional(n)),extras=a.filter(optional).sort((x,y)=>score(y)-score(x));
 for(const n of extras){const redundant=kept.some(p=>Math.abs(n.t-p.t)<Math.min(.09,step*.65)&&Math.abs(n.m-p.m)<=1&&Math.min(n.t+n.dur,p.t+p.dur)>Math.max(n.t,p.t)+.035);if(redundant&&kept.some(p=>p.r!==n.r||p.m===n.m)){removed.add(n);report.removed++;report.byRole[n.r.name]=(report.byRole[n.r.name]||0)+1}else kept.push(n)}
 }
 for(let i=notes.length-1;i>=0;i--)if(removed.has(notes[i]))notes.splice(i,1);return report;
}
function layerIndex(n,meanForce,last){const f=clamp(n.pressure?.force??n.v,.01,.99),v=clamp(n.v,.01,.99),q=.72*f+.28*v+.18*(f-meanForce)+(n.focus?.055:0);return q>.57?1:q<.43?0:(last===0?1:0)}
function summarize(events){const roles={};for(const e of events){const r=roles[e.role]??={notes:0,recordedVariants:0,sourceCounts:{},maxShift:0,looped:0};r.notes++;r.maxShift=Math.max(r.maxShift,Math.abs(e.transposeSemitones||0));r.looped+=+(e.loop?.kind==='matched');for(const a of e.actualSources||[]){r.sourceCounts[a.sample]=(r.sourceCounts[a.sample]||0)+1;if(a.kind!=='primary')r.recordedVariants++}}for(const r of Object.values(roles)){r.uniqueSamples=Object.keys(r.sourceCounts).length;r.maxSampleRepeats=Math.max(0,...Object.values(r.sourceCounts));r.notesPerUniqueSample=r.notes/Math.max(1,r.uniqueSamples)}return roles}


// Surrogate round robin. A single recording per pitch is the one artifact a
// listener names first: strike the same note twice and the identical waveform
// returns, which no player can do. The banks hold one take per pitch, so the
// variety has to be synthesised per note rather than selected from alternates.
// Deterministic in (seed, bank, pitch, role, onset): the same bed renders the
// same audio twice, and two notes of equal pitch in one bar still differ,
// which the previous bar+pitch hash could not express.
function variation(seed,bank,pitch,role,onsetSec,percussive){
 const ms=Math.round(Math.max(0,onsetSec||0)*1000),
  key=seed+'|'+(bank||'')+'|'+pitch+'|'+(role||'')+'|'+ms,
  a=hash(key),b=hash(key+'~b'),c=hash(key+'~c'),d=hash(key+'~d');
 const spread=percussive?3.0:5.5;
 return{
  cents:(a*2-1)*spread,                 // pitch: a fret, reed or bow never lands twice alike
  bright:1+(b*2-1)*0.07,                // timbre: strike and embouchure move
  attack:0.86+c*0.32,                   // transient: contact time varies
  startJitter:d,                        // unit position inside leading silence
  index:Math.floor(a*1e6)%997
 };
}
root.PBCSamplePerformance={version:6,variation,AUDIT,automatic,restraint,cull,layerIndex,summarize,cast,risk,rehearse,naturalAttack,offset,layerSchedule,releasePlan,envelope,layerPlan,layerTransition,analyze,plan,timbre,detune,automateFilter,automatePitch,loop,crossfade,layerWeights};
})(typeof window==='object'?window:globalThis);
