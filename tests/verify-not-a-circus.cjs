/* Clown-and-circus audit. A bed should sound grounded, not like a fairground.
   These are the tropes from that list which are measurable in a composed bed, each with the
   rate the app currently holds plus headroom. Run: node tests/verify-not-a-circus.cjs */
const assert=require('assert'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),load=require('./harness/load.cjs'),voice=require('./harness/voice.cjs');
const {P,ctx:X}=load(root),FAMOF=X.__H.FAMOF;
const SONG=JSON.parse(fs.readFileSync(path.join(__dirname,'verify-melody.cjs'),'utf8').match(/const SONG=(\{[\s\S]*?\});/)[1]);
function read(len,seed){const vb=voice(len,22050,seed),d=vb.getChannelData(0),H=Math.round(.025*vb.sampleRate),env=[];
 for(let i=0;i<d.length;i+=H){let q=0;for(let j=i;j<Math.min(d.length,i+H);j++)q+=d[j]*d[j];env.push(Math.sqrt(q/H))}
 const mx=Math.max(...env);env.forEach((v,i)=>env[i]=v/mx);return P.analyze(env,[{start:0,end:vb.duration}],vb)}
// a pop blend with folk and americana tints, the shape that used to let a carnival organ in
const BLENDS=[{drivepop:24,funk:20,indie:12,cinematic:8,folk:8,soul:8,americana:4,jazz:4,bossa:4,synthpop:4},
 {indie:40,drivepop:20,folk:20,americana:10,chamber:10},
 {funk:50,soul:30,jazz:20}];
// which blends genuinely ask for a folk or liturgical colour (a tenth of the blend or more)
const FOLKISH=['folk','americana','chamber','bluegrass','celtic','gospel','baroque','world','bossa'];
const asked=BLENDS.map(b=>{const tot=Object.values(b).reduce((a,v)=>a+v,0)||1;
 return FOLKISH.some(k=>(b[k]||0)/tot>=.10)});
const BELL=new Set(['mallet','kalimba','harpsi','steeldrum','vibes']);
const NOISEMAKER=/triangle|ratchet|vibraslap|woodblock|temple|whistle|bikehorn|kazoo|flexatone|jawharp/i;
(async()=>{
 const A=[0,1,2,3,4,5,6,7].map(i=>read(25.7,i+3));
 let beds=0,notes=0,lockN=0,lockD=0,organ=0,folkpluck=0,noise=0,clipN=0,flatN=0,flatD=0,octLeap=0,melN=0,hardPan=0,oomPah=0;
 for(const [bi,blend] of BLENDS.entries())for(let i=0;i<8;i++){
  const o={seed:7000+bi*100+i,piece:null,genre:'mix',blend,song:SONG,emotion:5,faith:.5,fidelity:.5,L:30,A:A[i]};
  const c=X.__H.compose(o);beds++;
  const ns=c.notes.filter(n=>!n.skip&&!n.r?.fx);notes+=ns.length;
  const mel=ns.filter(n=>n.mel===1&&!n.uni&&!n.sym).sort((a,b)=>a.B-b.B);melN+=mel.length;
  // 66, 75, 83: instruments whose association colours a whole bed, cast where no weighted genre asks for them
  // only a blend that does not actually ask for these counts as a violation: a bed that is a
  // fifth folk may reasonably carry a folk pluck, while a pop bed with a 4% americana tint
  // may not -- that tint was what used to license a fairground organ.
  if(!asked[bi])for(const v of Object.values(c.meta.detail.roles||{})){if(!v||!v.id)continue;const f=FAMOF(v.id);
   if(f==='organ'&&/pipeorgan|renorg|organ_loud|organ_ped/.test(v.id))organ++;
   if(f==='folkpluck')folkpluck++}
  // 73: a glockenspiel or xylophone shadowing the tune at the octave
  const mall=ns.filter(n=>BELL.has(FAMOF(n.r.id))&&n.mel!==1);
  lockD+=mall.length;lockN+=mall.filter(x=>mel.some(m=>Math.abs(m.B-x.B)<.06&&(x.m-m.m)%12===0)).length;
  // 30: micro-staccato, everything clipped
  clipN+=ns.filter(n=>n.d<=.14).length;
  // 31/40: machine-gun velocity on fast runs
  for(let k=0;k<mel.length-3;k++){const w=mel.slice(k,k+4);if(w[3].B-w[0].B>1.6)continue;flatD++;
   const vs=w.map(n=>n.v),mn=vs.reduce((a,b)=>a+b,0)/4;if(Math.sqrt(vs.reduce((a,b)=>a+(b-mn)**2,0)/4)<.02)flatN++}
  // 59: octave leaps that break register
  for(let k=1;k<mel.length;k++)if(Math.abs(mel[k].m-mel[k-1].m)>=12&&mel[k].B-mel[k-1].B<1)octLeap++;
  // 86-96: fairground noisemakers
  noise+=(c.hits||[]).filter(h=>!h.skip&&NOISEMAKER.test(String(h.n||''))).length;
  // 99: hard-panned extremes
  hardPan+=Object.values(c.meta.detail.mix||{}).filter(x=>x&&typeof x.pan==='number'&&Math.abs(x.pan)>.8).length;
  // 26: kick on 1 and snare on 2 and nothing else
  {const hits=(c.hits||[]).filter(h=>!h.skip),k=hits.filter(h=>/kick/.test(h.n)).map(h=>h.B%2),s=hits.filter(h=>/snare/.test(h.n)).map(h=>h.B%2);
   if(k.length>=6&&s.length>=6&&k.filter(x=>x<.1).length/k.length>.9&&s.filter(x=>Math.abs(x-1)<.1).length/s.length>.9)oomPah++}
 }
 const pct=(n,d)=>100*n/Math.max(1,d);
 const checks=[
  ['66 fairground or church organ cast unasked',organ,0,'parts'],
  ['75 banjo-family pluck cast unasked',folkpluck,0,'parts'],
  ['86-96 fairground noisemakers',noise,0,'hits'],
  ['99 hard-panned extremes',hardPan,0,'parts'],
  ['26 oom-pah: kick on 1, snare on 2 only',oomPah,0,'beds'],
 ];
 let fail=0;
 for(const [name,got,limit,unit] of checks){
  if(got>limit){console.log(`FAIL ${name}: ${got} ${unit}, want <=${limit}`);fail++}
  else console.log(`ok  ${name}: none`)}
 const rates=[
  ['73 mallet or bell shadowing the tune at the octave',pct(lockN,lockD),6],
  ['30 notes clipped to a micro-staccato',pct(clipN,notes),6],
  ['31/40 fast runs with flat velocity',pct(flatN,flatD),12],
  ['59 melody leaps of an octave or more',pct(octLeap,melN),3],
 ];
 for(const [name,got,limit] of rates){
  if(got>limit){console.log(`FAIL ${name}: ${got.toFixed(1)}%, want <=${limit}%`);fail++}
  else console.log(`ok  ${name}: ${got.toFixed(1)}% (limit ${limit}%)`)}
 console.log(`\n${beds} beds, ${notes} notes`+(fail?` -- ${fail} check(s) failed`:' -- grounded, not a circus'));
 process.exit(fail?1:0);
})();
