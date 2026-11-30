// SFZ engine checks against the banks' own published .sfz files (CC0 fixtures).
//   node tests/verify-sfz.cjs
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
global.window=global;require(path.join(__dirname,'..','sfz.js'));
const S=window.PBCSfz,fx=f=>fs.readFileSync(path.join(__dirname,'fixtures',f),'utf8');

// note names, the SFZ default where middle C = C4 = 60
assert.equal(S.key('c4'),60);assert.equal(S.key(60),60);assert.equal(S.key('F#3'),54);
assert.equal(S.key('Bb-1'),10);assert.equal(S.key('C0'),12);

// ---- Meta Piano: every key sampled, four velocity layers, equal-power crossfades ----
const piano=S.parse(fx('meta-piano.sfz'),{basePath:'https://x.test/meta-piano'});
const ps=S.summary(piano);
assert.equal(ps.regions,352);assert.equal(ps.recordedPitches,88);
assert.deepEqual(ps.keyRange,[21,108]);assert.equal(ps.velocityLayers,4);
assert.equal(ps.crossfaded,true);assert.equal(piano.partial,false);
assert.equal(piano.control.default_path,'ogg/');
{const r=S.pick(piano,{pitch:60,velocity:100});
 assert.equal(r.url,'https://x.test/meta-piano/ogg/INSPiano_Vel04_C4_01.ogg');
 assert.equal(r.transposeSemitones,0,'every key is its own recording: no pitch shifting');}
// a note inside a crossfade sounds two layers, and the pair is level-matched
for(const vel of [30,64,96]){const m=S.match(piano,{pitch:60,velocity:vel});
 assert.equal(m.length,2,'crossfade should sound two layers at vel '+vel);
 const sum=m.reduce((s,x)=>s+x.gain*x.gain,0);
 assert(Math.abs(sum-1)<0.12,'equal-power crossfade at vel '+vel+', got '+sum.toFixed(3));}
// amp_veltrack=0: the layers keep their recorded levels instead of velocity scaling gain
assert.equal(S.pick(piano,{pitch:60,velocity:127}).region.amp_veltrack,0);

// ---- Growlybass clean: four velocity layers x four round-robin takes ----
const gb=S.parse(fx('growlybass_clean.sfz'),{basePath:'https://x.test/gb'});
const gs=S.summary(gb);
assert.equal(gs.takesPerLayer,4,'four takes per layer');
assert.equal(gb.hasRoundRobin,true);
{const takes=new Set();
 for(const r of [0.05,0.3,0.55,0.8])takes.add(S.pick(gb,{pitch:48,velocity:100,random:r}).samplePath);
 assert.equal(takes.size,4,'four random draws give four different recordings, got '+[...takes]);
 assert([...takes].every(t=>/_f_rr[1-4]\.wav$/.test(t)),'all four are the same dynamic: '+[...takes]);}
{const layers=new Set();
 for(const v of [20,70,100,125])layers.add(S.pick(gb,{pitch:48,velocity:v,random:0.1}).samplePath);
 assert.equal(layers.size,4,'velocity selects four dynamics, got '+[...layers]);}
// 18 recorded pitches over the sustained range: between them the engine shifts, never far
{let worst=0;for(let p=33;p<=79;p++){const r=S.pick(gb,{pitch:p,velocity:100,random:0.1});
  assert(r,'no region for pitch '+p);worst=Math.max(worst,Math.abs(r.transposeSemitones))}
 assert(worst<=4,'nearest recorded pitch within 4 semitones, worst '+worst);}
// The published file's real limits, which a hand-written per-pitch map hides: the sustains
// stop at 79, MIDI 80 is sampled by nothing at all, and 81-84 are scrape noises, not notes.
{assert.equal(S.pick(gb,{pitch:80,velocity:100}),null,'MIDI 80 is a hole in this bank');
 const top=S.pick(gb,{pitch:82,velocity:100});
 assert(top&&/^scrape\//.test(top.samplePath),'81-84 are scrapes');
 const sus=p=>{const r=S.pick(gb,{pitch:p,velocity:100,random:.1});return r&&/^sustain\//.test(r.samplePath)};
 assert(sus(79)&&!sus(81),'the playable sustained range ends at 79');}

// ---- Meta Nylon Guitar: string groups, keyswitched play styles, per-string channels ----
const ng=S.parse(fx('meta-nylon-guitar.sfz'),{basePath:'https://x.test/ng'});
const ns=S.summary(ng);
assert.equal(ns.groups,6,'six strings choke each other');
assert.deepEqual(ns.keyswitches,[24,25,26],'auto / finger / pick');
{const f=S.pick(ng,{pitch:60,velocity:100,keyswitch:25}),p=S.pick(ng,{pitch:60,velocity:100,keyswitch:26});
 assert(/Finger/.test(f.samplePath),'keyswitch 25 is the fingerstyle take');
 assert(/Pick/.test(p.samplePath),'keyswitch 26 is a pick take');
 assert.equal(f.group,f.offBy,'a new note on a string cuts the one ringing on it');}
{const strings=new Set();
 for(const ch of [2,3,4,5])  {const r=S.pick(ng,{pitch:52,velocity:100,chan:ch,keyswitch:25});if(r)strings.add(r.samplePath)}
 assert(strings.size>=3,'the same pitch exists on several strings, got '+strings.size);}

// ---- variants: the distinct sample sets a per-pitch loader needs ----
{const v=S.variants(gb);
 assert.equal(v.length,gs.variants);
 assert(v.every(x=>x.keys.length&&Object.keys(x.urls).length===x.keys.length));
 // 4 sustained layers x 4 takes over 33-79, plus 4 scrape takes at 81-84
 const sus=v.filter(x=>x.keys.length>=40);
 assert.equal(sus.length,16,'four velocity layers x four takes, got '+sus.length);
 assert(sus.every(x=>x.keys[0]===33&&x.keys.at(-1)===79));
 assert.equal(v.length-sus.length,4,'four scrape takes');}

// ---- ARIA extensions: #define substituted, #include reported, program marked partial ----
{const p=S.parse('#define $N 60\n#define $EXT flac\n<region> key=$N sample=a.$EXT\n',{basePath:'b'});
 assert.equal(p.regions.length,1);assert.equal(p.regions[0].lokey,60);
 assert.equal(p.regions[0].samplePath,'a.flac');
 const q=S.parse('#include "more.sfz"\n');
 assert.deepEqual(q.includes,['more.sfz']);assert.equal(q.partial,true);}

// ---- no General MIDI anywhere in the shipped engine ----
{const h=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8'),q=fs.readFileSync(path.join(__dirname,'..','quality.js'),'utf8');
 for(const [name,txt] of [['index.html',h],['quality.js',q]]){
  assert(!/gm_[a-z]/.test(txt),name+' still names General MIDI presets');
  assert(!/midi-js-soundfonts|FluidR3/i.test(txt),name+' still loads a General MIDI soundfont');}}

console.log('ok  SFZ engine: Meta Piano 4 crossfaded layers over 88 keys, Growlybass 4 layers x 4 takes,');
console.log('ok  nylon guitar 6 string groups and 3 keyswitched styles, variants, ARIA defines, no General MIDI');
