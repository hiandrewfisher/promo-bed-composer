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
 acguitar:[.10,.30,.10,0],elguitar:[.10,.29,.16,.8],guitar:[.10,.25,.12,.6],piano:[.04,.23,.06,0],epiano:[.04,.20,.09,0],harp:[.05,.22,.07,0],pluck:[.06,.25,.09,0],pizz:[.07,.24,.10,0],bassU:[.10,.24,.12,.5],ebass:[.10,.22,.10,.5],mallet:[.04,.20,.06,0],vibes:[.08,.19,.10,0],organ:[.12,.12,.15,0]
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
function timbre(p,q){q=clamp(q,0,1);const i=Math.min(2,Math.floor(q*3)),u=smooth(q*3-i),pressure=p.pressure[i]*(1-u)+p.pressure[i+1]*u;const arc=Math.sin(Math.PI*q),noise=.05*Math.sin(p.phase+q*5.2)+.025*Math.sin(p.phase*.7+q*9.1);return clamp(1+p.f[1]*(pressure-1)*(.55+.45*p.strength)+p.f[0]*(p.force-.5)*.45+p.f[2]*p.strength*(arc-.5)*.35+noise*p.strength,.62,1.28)}
function detune(p,q){const drift=p.f[3]*p.strength*(.55*Math.sin(p.phase+q*4.1)+.25*Math.sin(p.phase*.67+q*8.7));return clamp(drift,-3,3)}
function automateFilter(param,p,start,dur,base){if(!p||!(dur>.09)||!Number.isFinite(base))return false;const N=Math.min(24,Math.max(5,Math.ceil(dur*15))),curve=Array.from({length:N},(_,i)=>clamp(base*timbre(p,i/(N-1)),350,20000));param.cancelScheduledValues(start);param.setValueAtTime(curve[0],start);for(let i=1;i<N;i++)param.linearRampToValueAtTime(curve[i],start+dur*i/(N-1));return true}
function automatePitch(param,p,start,dur,base){if(!p||!p.sustained||p.recordedVibrato||!(dur>.28)||!p.f[3])return false;const N=Math.min(18,Math.max(5,Math.ceil(dur*9)));param.setValueAtTime(base+detune(p,0),start);for(let i=1;i<N;i++)param.linearRampToValueAtTime(base+detune(p,i/(N-1)),start+dur*i/(N-1));return true}
function loop(source,p,buffer){const z=p?.a.loop;if(!z||z.end>=buffer.duration||z.start<0||z.end<=z.start+.08)return false;source.loop=true;source.loopStart=z.start;source.loopEnd=z.end;return true}
function layerWeights(q,correlation=.35){q=clamp(q,0,1);const a=Math.cos(q*Math.PI/2),b=Math.sin(q*Math.PI/2),norm=Math.sqrt(1+2*clamp(correlation,0,1)*a*b);return[a/norm,b/norm]}
function crossfade(a,b,start,end){if(end<=start)return;for(let i=0;i<=10;i++){const q=i/10,[x,y]=layerWeights(q),t=start+(end-start)*q;if(i===0){a.setValueAtTime(x,t);b.setValueAtTime(y,t)}else{a.linearRampToValueAtTime(x,t);b.linearRampToValueAtTime(y,t)}}}
root.PBCSamplePerformance={version:1,analyze,plan,timbre,detune,automateFilter,automatePitch,loop,crossfade,layerWeights};
})(typeof window==='object'?window:globalThis);
