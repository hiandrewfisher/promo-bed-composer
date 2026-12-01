const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
require('../studio-calibration.js');
const C=globalThis.PBCInstrumentCalibration;
assert(C,'calibration module exports its API');
assert.equal(Object.keys(C.profiles).length,20);
const mappings=[
 ['nylon','guitar','keys','rx','acousticGuitar'],
 ['eguitar','guitar','pulse','rx','electricGuitar'],
 ['tenorsax','reed','lead','hq','tenorSax'],
 ['weresax_p','reed','lead','rx','altoSax'],
 ['saxello','reed','lead','rx','sopranoSax'],
 ['clarinet','reed','lead','hq','clarinet'],
 ['trumpet','brass','lead','rx','trumpet'],
 ['horn','brass','lead','hq','frenchHorn'],
 ['vibes','mallet','keys','rx','vibraphone'],
 ['cello','solo','lead','deep','cello'],
 ['strings','ens','pad','hq','atmosphericTexture'],
 ['felt','piano','keys','hq','feltPiano'],
 ['drums','perc','drums','hq','percussion']
];
for(const [id,kind,role,source,name] of mappings)assert.equal(C.resolve(id,kind,role,source)?.name,name,id);
for(const [id,kind,role,source] of [
 ['grand','piano','keys','rx'],['oboe','reed','lead','hq'],['marimba','mallet','color','hq'],
 ['a4_gritpad','synpad','pad','sy'],['mtg_bari','reed','lead','rx']
])assert.equal(C.resolve(id,kind,role,source),null,id+' must not receive an unrelated instrument profile');
const base={hpf:70,pan:-.2,eq:[],comp:[-20,2,.02,.2],verb:{t:'room',s:.2},pre:.005};
const applied=C.apply(base,'nylon','guitar','keys','rx');
assert.equal(applied.profile.hpfHz,92);
assert.deepEqual(applied.strip.eq,[['p',310,-2.5,1.8],['p',3150,-2.2,4.8]]);
assert(Math.abs(applied.strip.comp[2]-(.02*.55+.026*.45))<1e-9);
assert.equal(applied.strip.pre,.02);
assert(applied.strip.verb.s>.2);
for(const family of [1,2,3,4])for(const hz of [31,40,85,170,350,700,1400,2800,5600,11200,12500])assert(Number.isFinite(C.masterTarget(family,[hz])[0]));
assert.equal(C.familyForGenre('cooljazz'),1);
assert.equal(C.familyForGenre('cinematic'),2);
assert.equal(C.familyForGenre('brooklyn'),3);
assert.equal(C.familyForGenre('bedroomlofi'),4);
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const performance=fs.readFileSync(path.join(root,'sample-performance.js'),'utf8');
assert(html.includes('studio-calibration.js?v=2'),'calibration module loads before rendering');
assert(html.includes('PBCInstrumentCalibration?.apply'),'calibration is applied to channel strips');
assert(html.includes('PBCInstrumentCalibration?.masterTarget'),'reference-family EQ is used by mastering');
assert(html.includes('p.model=named'),'per-instrument physical model reaches sample-performance DSP');
assert(html.includes('calibration:st.calibration||null'),'calibration is exposed in channel diagnostics');
assert(html.includes('studioLeadSlot'),'melody fundamental is measured for instrument slotting');
assert(html.includes('leadSlotDb:-2.5'),'melody masking cut is applied to non-lead buses');
assert(performance.includes('bowedvibes:[.12,.30,.28,0]'));
assert.equal(C.resolve('strumstick','pluck','riff','rx'),null,'unmatched plucked instrument is not mislabeled as high-strung guitar');
assert.equal(C.version,2);
console.log('Resonance Studio calibration:',mappings.length,'instrument mappings, 20 profiles, 4 master families, strip DSP and runtime wiring PASS');