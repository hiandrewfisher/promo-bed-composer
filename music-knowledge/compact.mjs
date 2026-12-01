/* v7: shared conditional behaviors, no reference audio or per-song runtime lookup.
   Observations come from mixtures. Scores are weak priors, not transcriptions. */
const C=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), sum=a=>a.reduce((s,x)=>s+x,0),
 mean=a=>sum(a)/Math.max(1,a.length), norm=a=>{const s=sum(a);return a.map(x=>s>0?x/s:1/a.length)},
 pc=x=>((x%12)+12)%12, rnd=x=>Math.round(x*1e5)/1e5,
 fold=b=>b>150?b/2:b<75?b*2:b, log=x=>Math.log(Math.max(1e-9,x)),
 prng=seed=>{let s=2166136261;for(const c of String(seed))s=Math.imul(s^c.charCodeAt(0),16777619);return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}},
 gauss=R=>Math.sqrt(-2*log(R()))*Math.cos(2*Math.PI*R()),
 features=a=>{const r=a.rhythm,h=a.harmony,m=a.production;return [fold(r.bpm),r.periodicity,r.onsets_per_second,m.rms_dbfs[1],m.rms_dbfs[2]-m.rms_dbfs[0],m.crest_db,m.side_energy,...m.band_power,m.centroid_hz[1],h.major_triad_fraction,1-h.root_motion[0],mean(r.beat_flux.map(b=>Math.sqrt(mean(b.map(v=>(8*v-1)**2))))),m.section_change_median[0]]};
export function fitBehaviors(vocab,model){
 const rows=Object.values(vocab.recordings),X=rows.map(features),D=X[0].length,N=X.length;
 if(N!==model.count||X.some(x=>x.length!==D||x.some(v=>!Number.isFinite(v))))throw Error('Invalid vocabulary');
 const avg=Array.from({length:D},(_,i)=>mean(X.map(x=>x[i]))),scale=avg.map((m,i)=>Math.max(1e-8,Math.sqrt(mean(X.map(x=>(x[i]-m)**2))))),bounds=[0,1].map(k=>avg.map((_,i)=>(k?Math.max:Math.min)(...X.map(x=>x[i]))));
 const ids=model.groups.map(()=>[]); X.forEach((x,j)=>{let best=Infinity,k=0;model.groups.forEach((g,i)=>{const d=sum(g.center.map((v,h)=>((x[h]-v)/scale[h])**2));if(d<best){best=d;k=i}});ids[k].push(j)});
 if(ids.some((a,i)=>a.length!==model.groups[i].n))throw Error('Family assignments do not reconcile');
 const centers=ids.map(a=>avg.map((_,i)=>mean(a.map(j=>X[j][i]))));
 const Z=ids.map((a,g)=>a.map(j=>X[j].map((x,i)=>(x-centers[g][i])/scale[i])));
 const covariance=z=>Array.from({length:D},(_,i)=>Array.from({length:D},(_,j)=>mean(z.map(a=>a[i]*a[j]))));
 const shared=covariance(Z.flat()), notes='C C# D D# E F F# G G# A A# B'.split(' ');
 const groups=ids.map((a,g)=>{const local=covariance(Z[g]),w=a.length/(a.length+8),A=local.map((r,i)=>r.map((v,j)=>w*v+(1-w)*shared[i][j])),diag=A.map((r,i)=>Math.max(0,r[i])),factor=[];
 // Rank-four covariance factor; residual diagonal retains unexplained variance.
 for(let k=0;k<4;k++){let v=Array.from({length:D},(_,i)=>Math.sin((i+1)*(k+1)*1.618)),av;
 for(let t=0;t<30;t++){av=A.map(r=>sum(r.map((x,i)=>x*v[i])));const n=Math.hypot(...av);if(n<1e-10)break;v=av.map(x=>x/n)}
 const ev=Math.max(0,sum(v.map((x,i)=>x*sum(A[i].map((y,j)=>y*v[j])))));if(ev<1e-8)break;const f=v.map(x=>x*Math.sqrt(ev));factor.push(f.map(rnd));A.forEach((r,i)=>r.forEach((x,j)=>r[j]=x-f[i]*f[j]))}
 const residual=diag.map((v,i)=>rnd(Math.sqrt(Math.max(0,v-sum(factor.map(f=>f[i]**2))))));
 const relative=Array(12).fill(0);let mass=0;for(const j of a){const h=rows[j].harmony,k=notes.indexOf(h.key_candidate.split(' ')[0]),q=C(h.margin*4,.04,1);if(k<0)continue;mass+=q;for(let i=0;i<12;i++)relative[i]+=h.chroma[(i+k)%12]*q}
 return {extra:centers[g].slice(model.fields.length).map(rnd),factor,residual,chroma:norm(relative).map(rnd),confidence:rnd(mass/Math.max(1,a.length))}});
 return {schema:'music-knowledge/behavior/1',fields:['rootChange','fluxContrast','sectionDb'],scale:scale.map(x=>Number(x.toPrecision(8))),bounds,groups};
}
// Four register bands describe mixed-recording harmonic color, never instrument identity.
const toneCache=new WeakMap();
function toneProfiles(model){
 if(toneCache.has(model))return toneCache.get(model);
 const ratio=w=>20*Math.log10((sum(w.slice(3))+.025)/(sum(w.slice(0,3))+.025));
 const ranges=[80,160,320,640],pooled=ranges.map(f=>{let x=0,n=0;for(const g of model.groups)for(const [hz,count,w]of g.harmonics)if(hz===f){x+=count*ratio(norm(w));n+=count}return x/Math.max(1,n)});
 const bright=g=>10*Math.log10((sum(g.center.slice(13,16))+.001)/(sum(g.center.slice(7,13))+.001)),base=sum(model.groups.map(g=>g.n*bright(g)))/model.count;
 const data=model.groups.map(g=>({registers:ranges.map((f,i)=>{const h=g.harmonics.find(x=>x[0]===f);return h?C((ratio(norm(h[2]))-pooled[i])*.28*h[1]/(h[1]+80),-1.5,1.5):0}),noise:C((bright(g)-base)*.16,-1.25,1.25)}));
 toneCache.set(model,data);return data;
}
export function generate(model,seed=1,context={}){
 const R=prng(seed),b=model.behavior,ws=model.groups.map(g=>Math.pow(g.n+2,.65)*(Number.isFinite(context.bpm)?Math.exp(-.5*((context.bpm-g.center[0])/Math.max(18,g.variation[0]))**2):1)*(context.minor==null?1:.35+.65*(context.minor?1-g.center[17]:g.center[17])));let q=R()*sum(ws),i=ws.findIndex(x=>(q-=x)<0);if(i<0)i=ws.length-1;
 const g=model.groups[i],h=b?.groups[i];let values;
 if(h){const z=h.factor.map(()=>gauss(R));values=[...g.center,...h.extra].map((v,k)=>C(v+b.scale[k]*(sum(h.factor.map((f,j)=>f[k]*z[j]))+h.residual[k]*gauss(R))*.78,b.bounds[0][k],b.bounds[1][k]))}
 else values=g.center.map((x,j)=>x+g.variation[j]*(2*R()-1));
 const v=Object.fromEntries([...model.fields,...(b?.fields||[])].map((k,j)=>[k,values[j]])),power=norm(Array.from({length:model.bands.length-1},(_,j)=>Math.max(0,v['band'+j])));
 return {group:i,temporal:temporal(model,i,seed),tone:toneProfiles(model)[i],tempo:Math.round(v.tempo),tonic:Math.floor(R()*12),majorProbability:C(v.majorFraction),periodicity:C(v.periodicity),rootChange:C(v.rootChange??1-g.root[0]),fluxContrast:C(v.fluxContrast??.1),sectionDb:v.sectionDb??0,confidence:h?.confidence??0,pitchWeights:norm(h?.chroma||Array(12).fill(1)),rootWeights:norm(g.root),groove:g.groove.map(norm),harmonics:g.harmonics.map(([f,n,w])=>({f,n,weights:norm(w)})),mix:{bands:model.bands,power,rms:v.rms,dynamicRange:Math.max(0,v.dynamicRange),crest:v.crest,side:C(v.side)},onsets:Math.max(0,v.onsets)};
}

function temporal(model,i,seed){
 const m=model.temporal,g=m?.groups[i];if(!g)return null;
 const R=prng(seed+'|temporal'),z=g.factor.map(()=>gauss(R)),v=g.center.map((x,j)=>C(x+m.scale[j]*(sum(g.factor.map((f,k)=>f[j]*z[k]))+g.residual[j]*gauss(R))*.7,m.bounds[0][j],m.bounds[1][j]));
 return {...Object.fromEntries(m.fields.slice(0,9).map((f,j)=>[f,v[j]])),arc:v.slice(9),transitions:g.chordCandidateCounts,confidence:g.chordCandidateConfidenceMedian};
}
// The acoustic recurrence statistic guides the amount of variation, not a purported transcribed motif.
export function writingProfile(k,p,bpm){
 if(!k?.temporal)return p;
 const t=k.temporal,variation=C((t.recurrenceRatio-.3)/.9),activity=C(k.onsets*60/Math.max(40,bpm)/2.5,.45,1.5),development=C(t.energyChange8s/5),density=C(p.density*(.45+.55*activity),.45,2.5);
 return {...p,density,hold:C(p.hold*(1.04-.10*variation),.62,.98),span:C(p.span*(.85+.30*development),5,13),contrast:C(.20+.70*development,.2,.85),returnGoal:.9-.27*variation,answerGoal:.58-.23*variation,chorusGoal:.72-.27*variation,knowledge:k};
}
export function transitionScore(k,a,b){
 const t=k?.temporal;if(!t||!a||!b||!Number.isFinite(a.root)||!Number.isFinite(b.root))return 0;
 const quality=x=>x.pcs.includes(pc(x.root+3))&&!x.pcs.includes(pc(x.root+4))?1:0,
 q=quality(a),r=quality(b),d=pc(b.root-a.root),row=t.transitions[q],n=sum(row.flat()),count=row[r][d];
 // Sparse, mixture-derived candidate triads are deliberately smoothed and confidence weighted.
 return C(Math.log((count+2)/(n/24+2))*t.confidence*.08,-.07,.07);
}
function arcGain(k,time,L){
 const a=k?.temporal?.arc;if(!a||!(L>0))return 1;
 // Ignore source intro/outro attenuation. Short beds need continuous audible music.
 const x=1+C(time/L,0,1)*5,i=Math.min(5,Math.floor(x)),u=x-i,center=mean(a.slice(1,7)),db=a[i]*(1-u)+a[i+1]*u-center,span=C(k.temporal.energyChange8s*.45,.35,2);
 return 10**(C(db*.35,-span,span)/20);
}
export function performanceShape(k,notes,o){
 if(!k?.temporal)return {adjusted:0};
 let adjusted=0;for(const n of notes){if(n.skip||n.r?.fx||n.opening||!n.pressure||o.ch?.[n.r?.name]?.dyn!=null)continue;
 const p=n.pressure,focus=C(n.phraseFocus??.4),gain=arcGain(k,n.t,o.L),strength=C((o.emotion??1)/3,0,1),force=C((p.force??n.v)*(.85+.15*gain),.04,1);
 p.force=force;if(Array.isArray(p.points))p.points=p.points.map((x,i)=>C(x*(1+strength*.10*(gain-1)+.035*(focus-.4)*Math.sin(Math.PI*i/Math.max(1,p.points.length-1))),.04,1.6));adjusted++}
 return {adjusted};
}
// Score a symbolic proxy for sustained musical identity and contrast; not an acoustic metric.
export function compositionReview(k,c,L){
 const events=[...(c.notes||[]),...(c.hits||[])].filter(e=>!e.skip&&!e.r?.fx&&!e.uni&&!e.sym&&!e.opening&&Number.isFinite(e.t));
 if(!k?.temporal||events.length<3||L<4)return {score:50,available:false};
 const bins=Array.from({length:Math.max(1,Math.min(60,Math.ceil(L/4)))},()=>new Float64Array(16));
 for(const e of events){const b=bins[Math.min(bins.length-1,Math.max(0,Math.floor(e.t/4)))],v=(e.v??.5)**2;b[0]+=v;b[1]++;if(Number.isFinite(e.m))b[2+pc(e.m)]+=v;else b[14]+=v;b[15]+=Math.max(0,e.dur??.1)*v}
 const f=bins.map(b=>[Math.log1p(b[0]),Math.log1p(b[1]),...norm(Array.from(b.slice(2,14))),b[14]/Math.max(.01,b[0]),b[15]/Math.max(.01,b[0])]);
 const dist=(a,b)=>Math.sqrt(mean(a.map((x,i)=>(x-b[i])**2))),adj=f.slice(1).map((x,i)=>dist(x,f[i])),far=f.map((x,i)=>Math.min(...f.filter((_,j)=>Math.abs(i-j)>=3).map(y=>dist(x,y)))).filter(Number.isFinite);
 const ratio=far.length?mean(far)/Math.max(.02,mean(adj)):null,
 recurrence=ratio==null?.7:1-C(Math.abs(Math.log((ratio+.1)/(k.temporal.recurrenceRatio+.1)))/2),
 occupancy=bins.filter(b=>b[1]>0).length/bins.length,
 rate=new Set(events.map(e=>Math.round(e.t/.075))).size/L,
 density=1-C(Math.max(0,Math.abs(log((rate+.5)/(k.onsets+.5)))-.4)/1.5),
 score=100*(.42*recurrence+.36*density+.22*occupancy);
 return {score:rnd(score),available:true,recurrenceProxy:ratio==null?null:rnd(ratio),densityProxy:rnd(rate),occupancy:rnd(occupancy)};
}
// Actual final PCM: assess temporal loudness continuity and spectral distance without training or waveform matching.
export function audioReview(k,buffer,measuredBands,targetBands){
 if(!k?.temporal||!buffer)return null;
 const sr=buffer.sampleRate,a=buffer.getChannelData(0),b=buffer.numberOfChannels>1?buffer.getChannelData(1):a,win=Math.max(1,Math.floor(sr)),levels=[];
 for(let i=0;i<a.length;i+=win){let e=0,n=0;for(let j=i;j<Math.min(a.length,i+win);j+=8){e+=(a[j]*a[j]+b[j]*b[j])*.5;n++}levels.push(10*Math.log10(e/Math.max(1,n)+1e-12))}
 const core=levels.slice(1,-1),delta=core.slice(1).map((v,i)=>Math.abs(v-core[i])),active=core.filter(v=>v>-60),med=x=>x.length?[...x].sort((a,b)=>a-b)[x.length>>1]:0;
 const relative=x=>x.map(v=>v-mean(x.slice(4,10))),m=relative(measuredBands),t=relative(targetBands),error=Math.sqrt(mean(m.map((v,i)=>(v-t[i])**2)));
 return {bandErrorDb:rnd(error),energyChange1s:rnd(med(delta)),activeFraction:rnd(active.length/Math.max(1,core.length)),referenceEnergyChange1s:k.temporal.energyChange1s,method:'actual PCM diagnostics; not a perceptual score'};
}

const rel=(w,i)=>C(log((w[i]+.025)/(1/w.length+.025)),-1,1),
 slot=B=>Math.floor(pcBeat(B)*8)%8,pcBeat=B=>((B%1)+1)%1;
export function harmonyScore(k,arr,key){
 if(!k||!arr.length)return 0;const w=norm(k.rootWeights.map((x,i)=>i?x:0)),motion=[],color=[];
 for(let i=0;i<arr.length;i++){const a=arr[i],n=arr[(i+1)%arr.length],d=pc(n.root-a.root);if(d)motion.push(rel(w,d));color.push(mean(a.pcs.map(p=>rel(k.pitchWeights,pc(p-key)))))}
 // Nonzero root transitions only; stationary mixture estimates cannot set chord durations.
 return C(.12*mean(motion)+.07*k.confidence*mean(color)+mean(arr.slice(1).map((b,i)=>transitionScore(k,arr[i],b))),-.22,.22);
}
export function phraseScore(k,p,d,arr,key){
 if(!k||!p.length)return 0;const pitch=mean(p.map(m=>rel(k.pitchWeights,pc(m-key)))),rhythm=mean(arr.map((e,i)=>{const x=C(d[i]/Math.max(.15,arr[i+1]?arr[i+1].B-e.B:d[i]),0,1);return (x-.5)*rel(k.groove[1],slot(e.B))}));
 return C(3*k.confidence*pitch+3*k.periodicity*rhythm,-3,3);
}
export function durationVariant(k,d,arr,end,variant){
 if(!k||variant%3!==0)return d;const n=d.length;
 for(let i=0;i<n-1;i++){const gap=arr[i+1].B-arr[i].B;if(gap<.12||arr[i].opening||arr[i].intentional)continue;const a=rel(k.groove[1],slot(arr[i].B)),phrase=Math.sin(Math.PI*i/Math.max(1,n-1));d[i]=C(d[i]*(1+C(.10*(2*phrase-1)+.20*k.periodicity*a,-.24,.24)),.05,Math.max(.05,gap-.025))}
 return d;
}
export function perform(k,events,o,drumGroup){
 if(!k||o.song?.feel===0)return {adjusted:0};const parts=new Map(),strength=C((o.song?.feel??1)*(.25+.55*k.periodicity),0,1);let adjusted=0;
 for(const e of events){if(e.skip||e.opening||e.uni||e.sym||e.r?.fx||!Number.isFinite(e.B)||!Number.isFinite(e.v)||e.v<=0)continue;const name=e.r?.name??drumGroup?.[e.n]??'perc';if(name==='fx'||name==='mech'||o.ch?.[name]?.dyn!=null)continue;const a=parts.get(name)||[];a.push(e);parts.set(name,a)}
 for(const [name,a]of parts){const band=/^(bass|sub|kick|tom)/.test(name)?0:/^(hat|cym|perc)/.test(name)?2:1,weights=a.map(e=>arcGain(k,e.t,o.L)*(1+strength*(.16*rel(k.groove[band],slot(e.B))+.055*(e.phraseFocus??.4)))),before=sum(a.map(e=>e.v**2)),after=sum(a.map((e,i)=>(e.v*weights[i])**2)),gain=Math.sqrt(before/Math.max(1e-12,after));for(let i=0;i<a.length;i++){const e=a[i],v=C(e.v*C(weights[i]*gain,.82,1.18),.04,1);if(Math.abs(v-e.v)>1e-5)adjusted++;e.v=v}}
 return {adjusted,roles:parts.size};
}
export function arrangementScore(k,c,L){
 if(!k||L<8)return 0;const on=new Set();for(const e of [...c.notes,...c.hits])if(!e.skip&&!e.uni&&!e.sym&&!e.r?.fx&&Number.isFinite(e.t))on.add(Math.floor(e.t/.075));
 // Acoustic onset estimates are not exact note counts: use only a gentle ranking tie-breaker.
 const rate=on.size/L;return -2*C(Math.abs(log((rate+.5)/(k.onsets+.5)))-.4,0,1);
}
function project(k,ranges){
 const p=k.mix.power,b=k.mix.bands;return ranges.map(([l,h])=>sum(p.map((v,i)=>v*Math.max(0,log(Math.min(h,b[i+1])/Math.max(l,b[i])))/log(b[i+1]/b[i]))));
}
export function balance(k,spec,out,bands,o,lead){
 if(!k||o.mineBuf||!out.g)return null;const names=Object.keys(spec).filter(n=>n!=='mine'),target=norm(project(k,bands)),base={...out.g},g=out.g;let moves=0;
 if(names.length<2||names.some(n=>Array.from(spec[n]).some(x=>!Number.isFinite(x))))return null;
 const loss=()=>{const x=norm(target.map((_,i)=>sum(names.map(n=>spec[n][i]*10**((g[n]||0)/10)))));return mean(x.map((v,i)=>(log(v+.025)-log(target[i]+.025))**2))+.025*mean(names.map(n=>((g[n]||0)-(base[n]||0))**2))};
 let best=loss(),before=best;for(let pass=0;pass<3;pass++)for(const n of names){if(n===lead||o.ch?.[n]?.lvl!=null||/^(fx|mech|harm_)/.test(n))continue;const v=g[n]||0;let chosen=v;for(const d of [-.6,.6]){const a=C(v+d,Math.max(-26,(base[n]||0)-1.8),Math.min(/^(bass|sub|drums)$/.test(n)?2:12,(base[n]||0)+1.8));if(Math.abs(a-(base[n]||0))>1.801)continue;g[n]=a;const z=loss();if(z<best-1e-8){best=z;chosen=a}}g[n]=chosen;if(chosen!==v)moves++}
 return {before:rnd(before),after:rnd(best),moves,method:'bounded decoded-sample energy estimate'};
}
export function masterTarget(k,bands,existing){
 if(!k)return existing;const t=project(k,bands.map(f=>[f/Math.SQRT2,f*Math.SQRT2])).map(x=>10*Math.log10(Math.max(1e-8,x))),valid=bands.map((f,i)=>f>=125&&f<=2000?i:-1).filter(i=>i>=0),offset=mean(valid.map(i=>existing[i]-t[i]));
 return existing.map((x,i)=>bands[i]*Math.SQRT2>k.mix.bands.at(-1)?x:x+C((t[i]+offset-x)*.65,-4,4));
}
// Sample-local analysis is a bounded, disposable cache, not training.
const sampleColorCache=new WeakMap();
function sampleColor(buffer,hz){
 let m=sampleColorCache.get(buffer);if(!m)sampleColorCache.set(buffer,m=new Map());
 const sr=buffer.sampleRate,key=Math.round(hz/100)*100;
 if(m.has(key))return m.get(key);
 const a=1-Math.exp(-2*Math.PI*Math.max(100,key)/sr),N=Math.min(buffer.length,Math.round(sr*.16)),offset=Math.max(0,Math.min(buffer.length-N,Math.round(sr*.025)));
 let high=0,total=0;
 for(let ch=0;ch<Math.min(2,buffer.numberOfChannels);ch++){const x=buffer.getChannelData(ch);let lp=x[offset]||0;for(let i=offset;i<offset+N;i++){const y=x[i];lp+=a*(y-lp);high+=(y-lp)**2;total+=y*y}}
 const v=C(high/Math.max(1e-12,total));if(m.size<8)m.set(key,v);return v;
}
// One sample-preserving dynamic shelf for pitched and unpitched sources.
// Corpus ratios supply a weak color preference; the actual sample limits the correction.
// Does not manufacture missing partials or equate mixture harmonics with isolated instruments.
export function instrumentColor(k,buffer,n,rate=1,percussive=false){
 if(!k?.tone||!buffer||!(rate>0)||!Number.isFinite(rate))return null;
 const midi=Number.isFinite(n.m)?n.m:60,frequency=440*2**((midi-69)/12),x=C(Math.log2(frequency/80),0,3),i=Math.min(2,Math.floor(x)),t=x-i,
 pref=percussive?k.tone.noise:k.tone.registers[i]*(1-t)+k.tone.registers[i+1]*t,
 hz=C(percussive?3200:frequency*3.5,850,5600),measured=sampleColor(buffer,hz/rate),
 force=C(n.pressure?.force??n.v??.5),sustained=!percussive&&n.dur>.22&&/^(reed|pipe|brass|bow|solo|ens|ss|rd|tb|synpad|synlead|synbrass|synth|organ|pad|voice)$/.test(n.r?.kind||''),
 guard=measured>.30?-.7*C((measured-.30)/.30):0,
 base=C(pref*1.4+guard,-2.0,1.6),p=n.pressure?.points||[1,1,1,1],duration=Math.max(.015,percussive?Math.min(.22,buffer.duration/rate):n.dur||.1),
 g=Array.from({length:4},(_,j)=>C(base*(j===0?.35:1)+(sustained?C((p[j]??1)-1,-.5,.5)*.9:0)+(j>0?.20*(force-.5):0),-1.8,1.5));
 return {hz,g,duration,measured,sustained};
}
export function colorNode(Ctx,input,k,buffer,n,rate,start,percussive=false){
 const p=instrumentColor(k,buffer,n,rate,percussive);if(!p)return input;
 const f=Ctx.createBiquadFilter();f.type='highshelf';f.frequency.value=p.hz;f.gain.setValueAtTime(p.g[0],start);
 for(let j=1;j<4;j++)f.gain.linearRampToValueAtTime(p.g[j],start+p.duration*j/3);
 input.connect(f);return f;
}
let pending;
export function load(){return pending??=(fetch(new URL('./model.json?v=7',import.meta.url),{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Musical knowledge '+r.status);return r.json()}).then(m=>{if(m.behavior?.schema!=='music-knowledge/behavior/1'||m.behavior.groups.length!==m.groups.length||m.temporal?.count!==m.count||m.temporal.groups.length!==m.groups.length)throw Error('Musical knowledge model version mismatch');return m}).catch(e=>{pending=null;throw e}))}
