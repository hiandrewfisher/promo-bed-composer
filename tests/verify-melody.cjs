// Melody, register and harmony checks that run in Node: no browser needed.
// Loads every page script in order with browser stubs (tests/harness/load.cjs)
// and composes beds against a synthetic speech-like read.
//   node tests/verify-melody.cjs
const assert=require('assert'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),load=require('./harness/load.cjs'),voice=require('./harness/voice.cjs');
const {P,ctx:X}=load(root);
const SONG={"soul": 5, "stableBed": 0.28, "underFull": 0.69, "afterFull": 0.95, "key": 10, "mode": "min", "bpm": 92, "sw": 0.65, "groove": "bb11", "gvar": 0.55, "kit": "pi", "pump": 0, "width": 0.97, "warmth": 0.09, "air": 1.4, "glue": 0.6, "loud": -14.1, "low": 0, "lowmid": 0, "mid": 0, "presence": 0, "high": 0, "feel": 1, "art": 1, "variety": 1, "varied": {"profile": "Pocket", "source": null, "exaggeration": 2.05, "amount": 0.86, "color": "triad", "prog": "ambient", "melody": "hook", "bpm": [48, 186.9]}, "blendStyle": 0.6, "slots": {"harm": "dubreggae", "groove": "soul", "ins": "soul", "tempo": "minimalism", "master": "minimalism", "lead": "minimalism"}, "expr": 1, "depth": 1, "hrtf": 0, "midDip": 2, "maxParts": 7, "thin": 0, "tame": 1, "tameAt": 0, "harm": 1, "rr": 1, "drift": 2.6, "monoHz": 130, "subHz": 30, "pocket": 1, "endCap": 0, "vWeight": 0.65};
function read(len,seed){const vb=voice(len,22050,seed),d=vb.getChannelData(0),H=Math.round(.025*vb.sampleRate),env=[];
 for(let i=0;i<d.length;i+=H){let q=0;for(let j=i;j<Math.min(d.length,i+H);j++)q+=d[j]*d[j];env.push(Math.sqrt(q/H))}
 const mx=Math.max(...env);env.forEach((v,i)=>env[i]=v/mx);return P.analyze(env,[{start:0,end:vb.duration}],vb)}
(async()=>{
 // 1. every bed gets a source tune, in every genre, as recently-used sources pile up
 for(const gk of ['soul','funk','drivepop','dubreggae','jazz','cinematic','folk','baroque']){const avoid=new Set();
  for(let s=0;s<25;s++){const pc=await P.pickPiece(4100+s*17,avoid,.5,gk);assert(pc,'no source tune for '+gk+' bed '+s);avoid.add(pc._i)}}
 console.log('ok  every bed gets a tune (8 genres x 25 consecutive beds)');
 // 2. melody in range, on top, harmonized, deterministic
 const chunk=JSON.parse(fs.readFileSync(path.join(root,'lib/c01.json')));let tune=0,harmonized=0,above=0,harm=0,tops=[],meds=[],twoH=0,chord3=0;
 for(let i=0;i<8;i++){const o={seed:700+i*53,piece:chunk[(i*13)%chunk.length],genre:'mix',blend:{soul:96,synthpop:83,indie:72},song:SONG,emotion:5,faith:.5,fidelity:.5,L:30,A:read(25.7,i+3)};
  const c=X.__H.compose(o);assert.equal(JSON.stringify(c.notes),JSON.stringify(X.__H.compose(o).notes),'composition not deterministic');
  const ns=c.notes.filter(n=>!n.skip&&!n.r?.fx),t=ns.filter(n=>n.mel===1&&!n.uni&&!n.sym),h=ns.filter(n=>n.mel===2);
  // every melody note carries two harmonies and sits over a chord of at least three tones
  for(const m of t){const two=h.filter(x=>x.m<m.m&&Math.abs(x.B-m.B)<.13).length>=2;if(two)twoH++;
   const pcs=new Set();for(const e of ns){if(e===m||e.mel===1)continue;if(e.B<=m.B+.08&&e.B+e.d>m.B+.02)pcs.add(((e.m%12)+12)%12)}
   if(pcs.size>=3)chord3++}
  assert(t.length>=12,'bed '+i+' has only '+t.length+' melody notes');
  const ms=t.map(n=>n.m).sort((a,b)=>a-b);meds.push(ms[ms.length>>1]);tops.push(ms.at(-1));
  tune+=t.length;harm+=h.length;for(const m of t)if(h.some(x=>Math.abs(x.B-m.B)<.13&&m.m-x.m>=3&&m.m-x.m<=10))harmonized++;
  for(const x of h){const at=t.filter(m=>Math.abs(x.B-m.B)<.13);if(at.length&&x.m>Math.max(...at.map(m=>m.m)))above++}}
 const med=[...meds].sort((a,b)=>a-b)[meds.length>>1];
 assert(med<=69,'melody centred too high: median MIDI '+med);
 assert(twoH/tune>=.85,'melody notes with two harmonies: '+(100*twoH/tune).toFixed(1)+'%, want >=85%');
 assert(chord3/tune>=.95,'melody notes over a three-note chord: '+(100*chord3/tune).toFixed(1)+'%, want >=95%');
 assert(harmonized/tune>=.15,'melody barely harmonized: '+(harmonized/tune*100).toFixed(1)+'%');
 assert(above/Math.max(1,harm)<=.10,'harmony sits above the tune too often: '+above+'/'+harm);
 console.log('ok  melody median MIDI '+med+', '+(harmonized/tune*100).toFixed(0)+'% of melody notes harmonized, harmony above tune '+above+'/'+harm+', deterministic');
 process.exit(0)})().catch(e=>{console.error('FAIL',e.message);process.exit(1)});
