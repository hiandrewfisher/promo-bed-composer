/* Corpus Composer v1 */
const CorpusComposer=(function createEngine(){
const C=(x,a,b)=>Math.max(a,Math.min(b,x)),M=(x,n)=>((x%n)+n)%n,L=(a,b,t)=>a+(b-a)*t,H=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0};
function rng(s){let h=H(s);return()=>{h=(h+0x6d2b79f5)|0;let t=Math.imul(h^h>>>15,1|h);t^=t+Math.imul(t^t>>>7,61|t);return((t^t>>>14)>>>0)/4294967296}}
const pick=(r,a)=>a[Math.floor(r()*a.length)],uniform=(r,a,b)=>L(a,b,r()),weighted=(r,a,w)=>{let x=r()*w.reduce((s,v)=>s+v,0);for(let i=0;i<a.length;i++){x-=w[i];if(x<=0)return a[i]}return a.at(-1)},hz=p=>440*2**((p-69)/12);
// tempo range, minor probability, density, room send, decay, lead, support, groove
const styles={
"Intimate piano":[60,86,.50,.20,.16,1.7,"piano","piano","none"],
"Modern classical":[68,98,.46,.31,.19,2,"piano","bow","none"],
"Ambient cinematic":[54,80,.66,.17,.24,3,"bow","air","none"],
"Hopeful cinematic":[78,108,.20,.35,.20,2.2,"piano","bow","soft"],
"Minimalist":[76,116,.35,.42,.14,1.5,"piano","pluck","none"],
"Acoustic folk":[82,118,.23,.43,.10,1.1,"pluck","bow","folk"],
"Indie instrumental":[91,126,.36,.47,.10,1.1,"pluck","piano","indie"],
"Dream pop":[80,115,.47,.35,.23,2.5,"pluck","air","indie"],
"Warm jazz":[78,116,.28,.47,.10,1.2,"piano","pluck","jazz"],
"Bossa nova":[100,136,.24,.51,.08,.9,"pluck","piano","bossa"],
"Neo-soul":[72,104,.48,.45,.09,1.2,"piano","air","soul"],
"Lo-fi":[67,91,.49,.38,.11,1.4,"piano","pluck","soul"],
"Downtempo":[70,104,.53,.33,.17,2.1,"air","pluck","soul"],
"Organic electronic":[91,123,.48,.43,.14,1.6,"pluck","air","indie"],
"Ambient electronic":[62,96,.58,.22,.25,3,"air","bow","none"],
"Uplifting corporate":[100,128,.12,.43,.10,1,"pluck","piano","indie"],
"Funk groove":[98,129,.34,.57,.06,.8,"pluck","piano","funk"],
"Documentary tension":[66,102,.80,.30,.15,1.8,"bow","pluck","soft"]
};
// Values rounded from the actual corpus bank, Better Now piano, joint Raz
// resonators and Deep Blue Sea learned profiles. Not verified physical identities.
const piano=[[.489,.591,.672,.22,.592,.084,.229,.115,.104,.142,.088,.171],[1.431,.436,.229,.263,.387,.19,.427,.062,.147,.041,.041,.022],[1.479,.738,.353,.104,.277,.02,.027,.011,.011,.002,.004,.009],[1.697,.333,.195,.005,.006,.007,.004,.003,.002,.001,.001,.001],[1.768,.062,.027,.017,.006,.002,.007,0,0,0,0,0]];
const raz=[[.421,.414,.685,.064,.4,.078,.025,.027,.005,.028,.098,.023],[.898,.306,.255,.09,.125,.071,.08,.023,.01,.009,.009,.005],[.912,.296,.255,.055,.096,.04,.046,.014,.004,.005,.006,.005],[.843,.368,.309,.142,.162,.086,.066,.025,.019,.005,0,.004],[.712,.633,.278,.121,.037,.011,.005,.003,0,0,0,0]];
const razEnv=[[0,.834,.791,.613,.578,.535,.528,.489],[0,.842,.956,.862,.775,.698,.572,.361],[0,.929,.936,.898,.751,.437,.365,.299],[0,.782,.897,.912,.892,.858,.774,.661],[0,.601,.818,.9,.883,.809,.718,.568]];
const profiles=[[.986,.118,.079,.056,.038,.031,.023,.023,.018,.016,.014,.014],[.777,.575,.163,.137,.074,.081,.044,.052,.037,.031,.025,.029],[.604,.329,.663,.189,.101,.16,.042,.054,.078,.032,.028,.046],[.453,.845,.181,.164,.068,.09,.031,.056,.038,.03,.016,.027],[.931,.318,.098,.103,.061,.053,.04,.039,.03,.026,.019,.022],[.607,.354,.214,.617,.148,.13,.052,.161,.066,.059,.024,.06],[.627,.232,.231,.198,.602,.179,.085,.08,.089,.189,.053,.076],[.887,.212,.309,.163,.104,.119,.073,.066,.074,.048,.038,.049]];
const deep=[[.46,.297,.086,.062,.022,.025,.01,.011,.009,.005,.003,.003],[.338,.178,.09,.041,.083,.045,.022,.02,.027,.037,.016,.022],[.807,.092,.041,.017,.018,.007,.004,.003,.003,.002,.001,.001]],side=[.04922,.17862,.24414,.29418,.31187,.30362],gesture=[[150,.395,.070,.197,.056],[400,.232,.087,.145,.016],[1000,.203,.070,.151,.005],[3000,.186,.070,.128,.003],[24000,.087,.046,.046,0]];
const interp=(rows,p)=>{let x=C((p-36)/12,0,4),i=Math.floor(x);return rows[i].map((a,j)=>L(a,rows[Math.min(4,i+1)][j],x-i))};
const names=["C","C♯","D","E♭","E","F","F♯","G","A♭","A","B♭","B"],patterns=[[0,1.5,2.5],[.5,2,3],[0,2,3.5],[0,1,2.5],[0,.75,2.5],[.5,1.5,3],[0,1.5,3.25],[0,2.5],[1,2.5],[0,3]];
function compose(G,opt={}){
 if(!G?.byMode||!G.scores)throw Error("Missing historical grammar");
 const genre=opt.genre||"Intimate piano",s=styles[genre];if(!s)throw Error("Unknown genre");
 const [lo,hi,minorChance,density,wet,decay,lead,support,groove]=s;
 const seed=String(opt.seed??"1"),r=rng(seed+"|"+genre),seconds=C(Number(opt.seconds)||30,6,180),intensity=C(Number(opt.intensity??.65),.1,1),minor=r()<minorChance,mode=minor?"min":"maj",g=G.byMode[mode],scale=minor?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11],root=pick(r,[0,2,3,4,5,7,9,10,11]),bpm=Math.round(uniform(r,lo,hi)),beat=60/bpm,bar=4*beat,bars=Math.max(2,Math.ceil((seconds-.6)/bar)),notes=[],chords=[],motifs=[];
 const degree=d=>scale[M(d,7)]+12*Math.floor(d/7),pc=d=>M(degree(d),12),isJazz=/jazz|soul|Bossa|Lo-fi/.test(genre);
 const add=(role,t,d,p,v,art="normal")=>{t=Math.max(0,t);if(t>=seconds-.03||d<=.025)return;notes.push({role,t:+t.toFixed(5),d:+Math.min(d,seconds-t).toFixed(5),p,v:+C(v,.03,1).toFixed(4),art})};
 let bp=null;
 for(let k=0;k<40;k++){
  let path=[pick(r,[0,0,0,5,3])],quality=0;
  for(let b=1;b<bars;b++){let prev=path.at(-1),a=minor?[0,2,3,4,5,6]:[0,1,2,3,4,5],d=b===bars-1?0:b===bars-2&&bars>3?pick(r,[3,4,4,5]):b>=4&&b%8<3&&r()<.62?path[b%4]:weighted(r,a,a.map(d=>(1+(g.chords[pc(prev)+","+pc(d)]||0)**.38)*(d===prev?.42:1)*(d===4&&b%4!==3?.7:1)*(d===0&&b%4===3?1.6:1)));path.push(d);quality+=Math.log1p(g.chords[pc(prev)+","+pc(d)]||0)*.07-(d===prev?.4:0)}
  quality+=Math.min(4,new Set(path).size)*.6-Math.max(0,new Set(path).size-5)*.7+r()*.8;if(!bp||quality>bp.quality)bp={path,quality};
 }
 let prev=[48+root,55+root,60+root,64+root];
 for(let b=0;b<bars;b++){
  let d=bp.path[b],classes=[0,2,4,6].map(k=>M(root+degree(d+k),12)),best=null;
  for(let inv=0;inv<4;inv++)for(let low=45;low<=59;low++){let p=low+M(classes[inv]-low,12);if(p>60)continue;let v=[p];for(let j=1;j<4;j++){let z=v.at(-1)+1;v.push(z+M(classes[(inv+j)%4]-z,12))}if(v[3]>75)continue;let cost=v.reduce((a,x,j)=>a+Math.abs(x-prev[j]),0)+Math.abs(v[0]-53)*.3;for(let j=1;j<4;j++){let diff=v[j]-v[j-1];if(diff<2&&v[j]<59)cost+=8;if(diff>9)cost+=2}if(!best||cost<best.cost)best={v,cost}}
  prev=best?.v||prev;chords.push({bar:b,degree:d,tones:prev,bass:36+M(root+degree(d)-36,12),classes});
 }
 const pool=density<.29?patterns.slice(7):patterns.slice(0,8),rhA=pick(r,pool),rhB=pick(r,pool);
 function search(start,reference,variant){
  let best=null,end=Math.min(bars,start+2);
  for(let trial=0;trial<48;trial++){
   let seq=[],last=reference?.[0]?.p??(65+root%5),delta=0,score=0;
   for(let b=start;b<end;b++){
    let times=b===bars-1?[0,2]:b%2?rhB:rhA;
    for(let j=0;j<times.length;j++){
     let q=times[j],ch=chords[b],strong=j===0||Number.isInteger(q),ending=j===times.length-1&&b===end-1,a=[];
     for(let p=60;p<=79;p++)if(scale.includes(M(p-root,12))&&(ch.classes.includes(M(p,12))||(!strong&&!ending)))a.push(p);
     if(b===bars-1)a=a.filter(p=>[0,minor?3:4,7].includes(M(p-root,12)));
     let target=reference?.[seq.length%reference.length]?.p;if(target!==undefined&&variant)target+=seq.length<2?2:-1;
     let p=weighted(r,a,a.map(p=>{let d=p-last;return Math.exp(-.23*Math.abs(d)-Math.max(0,Math.abs(d)-5)*.55-(d===0?.5:0)-Math.abs(p-69)*.04)*(1+(g.interval[d]||0)**.28)*(1+(g.pairs[delta+","+d]||0)**.24)*(1+(g.degree[pc(ch.degree)+","+(strong?1:0)+","+M(p-root-pc(ch.degree),12)]||0)**.18)*(target===undefined?1:Math.exp(-Math.abs(p-target)*(variant?.44:.82)))}));
     let d=p-last;score+=Math.log1p(g.pairs[delta+","+d]||0)*.1-Math.max(0,Math.abs(d)-5)*.8+(ch.classes.includes(M(p,12))?.6:0);if(seq.length>=2&&seq.at(-1).p===p&&seq.at(-2).p===p)score-=2;
     let duration=((times[j+1]??4)-q)*uniform(r,.72,.98);seq.push({b,q,p,duration});last=p;delta=d;
    }
   }
   let range=Math.max(...seq.map(x=>x.p))-Math.min(...seq.map(x=>x.p));score+=Math.min(7,range)*.32-Math.max(0,range-12)*.8+new Set(seq.map(x=>x.p)).size*.16+r()*.9;if(reference)score+=seq.reduce((z,n,j)=>z+Math.max(0,3-Math.abs(n.p-reference[j%reference.length].p)),0)*.1;
   if(!best||score>best.score)best={seq,score};
  }
  return best.seq;
 }
 let theme=null;for(let b=0;b<bars;b+=2){let k=Math.floor(b/2)%4,seq=search(b,k===2?null:theme,k===1);if(!theme)theme=seq;motifs.push({bar:b,type:["statement","answer","contrast","return"][k],notes:seq})}
 const time=(q,role)=>q*beat+(q%1===.5&&isJazz?.035*beat:0)+uniform(r,-.009,.009)+(role==="snare"?.011:0);
 for(let b=0;b<bars;b++){
  let t=b*bar,ch=chords[b],last=b===bars-1,v=(.78+.16*Math.sin(Math.PI*(b+.5)/bars))*(.65+.35*intensity);
  add("bass",t,beat*(last?3.4:3.7),ch.bass,v*.7,"legato");
  if(!last&&groove!=="none"&&groove!=="soft")add("bass",t+time(2.5,"bass"),beat*.8,ch.bass+(r()<.3?7:0),v*.39);
  ch.tones.slice(0,3).forEach((p,j)=>add(support,t+j*.018,beat*3.5,p,v*(.46-j*.04),"legato"));
  if(!last&&density>.30){let order=pick(r,[[0,2,1,2],[0,1,2,1],[1,0,2,1]]);(groove==="bossa"?[.5,1.5,2.75,3.5]:[0,.75,2,2.75]).forEach((q,j)=>add(lead,t+time(q,lead),beat*uniform(r,.48,.92),ch.tones[order[j]]+(lead==="pluck"?12:0),v*uniform(r,.22,.36),"soft"))}
  if(groove!=="none"){let kicks=groove==="soft"?[0]:groove==="bossa"?[0,1.5,2.5]:groove==="funk"?[0,1.5,2,3.5]:[0,2,2.75];kicks.forEach(q=>{if(!last||q===0)add("kick",t+time(q,"kick"),.22,36,v*(q===0?.72:.45))});if(!last&&groove!=="soft"){(groove==="bossa"?[1.5,3]:[1,3]).forEach(q=>add("snare",t+time(q,"snare"),.13,52,v*.42));for(let j=0;j<8;j++)if(j%2===0||r()<density+.2)add("hat",t+time(j/2,"hat"),.07,83,v*(j%2?.23:.37))}}
 }
 for(const m of motifs)for(let j=0;j<m.notes.length;j++){let {b,q,p,duration}=m.notes[j],ch=chords[b],t=b*bar+time(q,lead),v=(.72+.15*Math.sin(Math.PI*(b+1)/bars))*(.7+.3*intensity)*uniform(r,.84,1.06);
  add(lead,t,duration*beat,p,v,j===0?"accent":"normal");
  let lower=ch.tones.filter(x=>x<=p-3&&M(p-x,12)!==0).sort((a,b)=>b-a).slice(0,2);
  if(lower.length<2){let pc=ch.classes.find(x=>x!==M(p,12)&&!lower.some(n=>M(n,12)===x));if(pc!==undefined)lower.push(48+M(pc-48,12))}
  lower.forEach((n,i)=>add(support,t+.011*(i+1),duration*beat*1.05,n,v*(.26-i*.04),"legato"));
 }
 notes.sort((a,b)=>a.t-b.t||a.p-b.p||a.role.localeCompare(b.role));
 const signature=JSON.stringify([bp.path,motifs.map(m=>m.notes.map(n=>[n.b,n.q,n.p-root,Math.round(n.duration*8)])),bpm,lead,support,groove]);
 return {seed,genre,seconds,bpm,beat,mode,key:names[root]+(minor?" minor":" major"),root,chords,motifs,notes,fingerprint:H(signature).toString(16).padStart(8,"0")+H([...signature].reverse().join("")).toString(16).padStart(8,"0"),production:{wet,decay:C(decay*Math.sqrt(100/bpm),.6,3.8),width:.65+wet*.9,density},grammarScores:G.scores};
}
// Each mechanism shares a pitch-dependent body and force-dependent spectral
// envelope. Attack, release, phase and external room are independent.
const ins={
piano:[.105,.006,.47,1.35,4e-5,.013,-.10],
pluck:[.085,.005,.21,2.7,1e-5,.023,.17],
bow:[.066,.14,.36,.17,0,.017,-.18],
air:[.052,.19,.62,.12,0,.026,.25],
bass:[.145,.015,.16,.65,0,.006,0],
kick:[.19,.002,.05,14,0,.02,0],
snare:[.065,.002,.07,17,0,.85,.06],
hat:[.026,.001,.025,36,0,.98,.25]
};
function render(score,sr=44100){
 const r=rng(score.seed+"|"+score.genre+"|sound"),N=Math.round(score.seconds*sr),left=new Float32Array(N),right=new Float32Array(N),T=4096,sine=Float32Array.from({length:T+1},(_,i)=>Math.sin(2*Math.PI*i/T)),sin=p=>{let i=p|0;return L(sine[i],sine[i+1],p-i)};
 for(const e of score.notes){
  const [level,attack0,release0,decay,stiff,noiseMix,pan0]=ins[e.role],per=["kick","snare","hat"].includes(e.role),f=e.role==="kick"?55:e.role==="snare"?175:e.role==="hat"?6600:hz(e.p),band=f<125?0:f<350?1:f<1000?2:f<3000?3:f<6000?4:5,st=side[band],g=gesture.find(x=>f<x[0])||gesture.at(-1),force=e.v;
  let a=e.role==="piano"?interp(piano,e.p):e.role==="bow"?interp(raz,e.p):e.role==="air"?deep[2]:e.role==="pluck"?deep[0].map((x,i)=>.68*x+.32*profiles[4][i]):profiles[4];
  if(per)a=e.role==="kick"?[1,.23,.06]:[1,.5,.13];
  a=a.map((x,i)=>x*Math.exp(-i*(1-force)*.12));let norm=Math.sqrt(a.reduce((s,x)=>s+x*x,0))||1;
  let modes=a.map((x,i)=>({a:x/norm,p:r()*T,step:(i+1)*Math.sqrt((1+stiff*(i+1)**2)/(1+stiff))*f*T/sr,k:Math.exp(-decay*(.48+i*.17)/sr)})).filter(m=>m.step<T*.45&&m.a>.001);
  const start=Math.round(e.t*sr),attack=C(attack0*(1.15-.35*force)+(!per&&e.role!=="piano"?g[2]*.09:0),.001,.25),release=release0*(.8+force*.3),len=Math.min(N-start,Math.ceil((e.d+release)*sr)),pan=C(pan0+uniform(r,-.05,.05),-.65,.65),lg=Math.sqrt((1-pan)*.5),rg=Math.sqrt((1+pan)*.5),gain=level*force*(e.art==="accent"?1.07:1),vib=e.role==="bow"?.0032:e.role==="air"?.0019:0,shape=e.role==="bow"?interp(razEnv,e.p):null,decays=e.role==="piano"||e.role==="pluck"||per,fadeK=Math.exp(-decay/sr),bendK=Math.exp(-37/sr),delay=Math.round((.004+st*.013)*sr);
  let n=0,low=0,envD=1,vphase=r()*T,bend=e.role==="kick"?1.4:0;
  for(let i=0;i<len;i++){
   const t=i/sr,x=Math.min(1,t/attack),rel=t<=e.d?1:Math.max(0,1-(t-e.d)/release)**2;let env=x*x*(3-2*x)*rel;
   if(decays){env*=.25+.75*envD;if(per)env*=envD;envD*=fadeK}
   if(shape){let u=C(t/Math.max(e.d,.05)*7,0,7),j=Math.floor(u);env*=.25+.75*L(shape[j],shape[Math.min(7,j+1)],u-j)}
   vphase+=5.1*T/sr;if(vphase>=T)vphase-=T;let drift=1+vib*sin(vphase)*Math.min(1,t*3)+bend;bend*=bendK;
   let tone=0;for(const m of modes){m.p+=m.step*drift;if(m.p>=T)m.p-=T*Math.floor(m.p/T);tone+=sin(m.p)*m.a;if(decays)m.a*=m.k}
   n=.28*n+.72*(r()*2-1);low+=.075*(n-low);let diff=e.role==="hat"||e.role==="snare"?n-low:low,y=gain*env*(tone*(1-noiseMix)+diff*noiseMix*(per?1.8:1)),j=start+i;
   left[j]+=y*lg;right[j]+=y*rg;if(!per&&j+delay<N){left[j+delay]+=y*rg*st*.10;right[j+delay]+=y*lg*st*.10}
  }
 }
 const p=score.production,delays=[.0297,.0371,.0411,.0533].map(x=>Math.max(1,Math.round(x*sr))),buf=delays.map(n=>new Float32Array(n)),idx=[0,0,0,0],damp=[0,0,0,0],fb=delays.map(n=>.001**(n/sr/p.decay)),read=[0,0,0,0];let dcL=0,dcR=0,lpL=0,lpR=0,peak=0,power=0;
 for(let i=0;i<N;i++){let l=left[i],rr=right[i],sum=0,ls=0,rs=0;for(let j=0;j<4;j++){read[j]=buf[j][idx[j]];sum+=read[j]}for(let j=0;j<4;j++){damp[j]+=.25*(sum*.5-read[j]-damp[j]);buf[j][idx[j]]=(j%2?rr:l)*.25+damp[j]*fb[j];idx[j]=(idx[j]+1)%delays[j];if(j%2)rs+=read[j];else ls+=read[j]}
  l+=p.wet*ls;rr+=p.wet*rs;dcL+=.003*(l-dcL);dcR+=.003*(rr-dcR);l-=dcL;rr-=dcR;lpL+=.23*(l-lpL);lpR+=.23*(rr-lpR);l=L(lpL,l,.77);rr=L(lpR,rr,.77);let mid=(l+rr)*.5,sd=(l-rr)*.5*p.width,x=C((N-i)/(sr*Math.min(1.4,score.seconds*.15)),0,1),fade=x*x*(3-2*x);left[i]=(mid+sd)*fade;right[i]=(mid-sd)*fade;peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));power+=left[i]**2+right[i]**2;
 }
 const rms=Math.sqrt(power/(2*N)),gain=Math.min(.91/Math.max(peak,1e-8),.128/Math.max(rms,1e-8));for(let i=0;i<N;i++){left[i]*=gain;right[i]*=gain}return {left,right,sampleRate:sr,peak:peak*gain,rms:rms*gain}
}
function wav(left,right,sr){const n=left.length,b=new ArrayBuffer(44+n*4),v=new DataView(b),str=(i,s)=>{for(let j=0;j<s.length;j++)v.setUint8(i+j,s.charCodeAt(j))};str(0,"RIFF");v.setUint32(4,36+n*4,true);str(8,"WAVE");str(12,"fmt ");v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,2,true);v.setUint32(24,sr,true);v.setUint32(28,sr*4,true);v.setUint16(32,4,true);v.setUint16(34,16,true);str(36,"data");v.setUint32(40,n*4,true);for(let i=0;i<n;i++){v.setInt16(44+i*4,Math.round(C(left[i],-1,1)*32767),true);v.setInt16(46+i*4,Math.round(C(right[i],-1,1)*32767),true)}return b}
function verify(G){let ids=new Set(),rendered=[],count=0;for(const genre of Object.keys(styles))for(let k=0;k<12;k++){let opt={genre,seed:"test-"+k,seconds:[6,25,60][k%3]},a=compose(G,opt),b=compose(G,opt);if(JSON.stringify(a)!==JSON.stringify(b)||ids.has(a.fingerprint)||!a.notes.length||a.chords.at(-1).degree!==0||a.notes.some(e=>!ins[e.role]||e.t<0||e.t>=a.seconds||e.d<=0||!Number.isFinite(e.v)||e.p<21||e.p>108))throw Error("Composition failed "+genre+" "+k);ids.add(a.fingerprint);count++;if(k===0){let x=render(a,12000);if(!Number.isFinite(x.rms)||x.rms<.001||x.peak>.911||x.left.some(v=>!Number.isFinite(v))||x.right.some(v=>!Number.isFinite(v)))throw Error("Render failed "+genre);rendered.push({genre,peak:+x.peak.toFixed(4),rms:+x.rms.toFixed(4)})}}return {count,unique:ids.size,rendered,sampleRate:12000,scope:"Determinism, fingerprint diversity, note bounds, tonic ending, finite audio; not an aesthetic or spectral-reconstruction certification"}}
return {genres:Object.keys(styles),compose,render,wav,verify};
})();
if(typeof module!=='undefined')module.exports=CorpusComposer;
if(typeof self!=='undefined')self.CorpusComposer=CorpusComposer;
