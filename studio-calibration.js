/* Resonance Studio reference-derived instrument and mastering calibration.
   Per-instrument stage coordinates are separate from four whole-mix reference families.
   Acoustic corrections never replace or synthesize a source recording. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
const raw={
 highStrungGuitar:[-.58,95,-2.5,4.8,28,.075,.24,.022],acousticGuitar:[.52,92,-2.5,4.8,26,.070,.22,.020],
 electricGuitar:[.64,98,-2.2,4.5,25,.065,.20,.018],baritoneGuitar:[-.04,34,-1.5,4.0,35,.090,.11,.015],
 atmosphericTexture:[0,115,-3.5,5.2,35,.100,.34,.024],altoSax:[-.28,105,-2.0,5.0,25,.075,.14,.017],
 tenorSax:[.28,105,-2.0,5.0,25,.075,.14,.017],sopranoSax:[.48,115,-2.2,5.2,22,.065,.16,.018],
 clarinet:[-.24,105,-2.0,4.8,25,.075,.14,.017],trumpet:[.24,110,-2.2,5.0,22,.065,.14,.017],
 frenchHorn:[-.20,95,-2.5,4.6,30,.085,.24,.021],vibraphone:[.56,100,-2.5,4.8,24,.065,.25,.022],
 bowedVibraphone:[-.56,110,-3.2,5.0,32,.095,.32,.023],percussion:[0,32,-1.5,4.2,32,.060,.12,.016],
 flugelhorn:[.02,105,-1.8,5.0,24,.070,.13,.016],cello:[-.22,85,-2.8,4.6,32,.090,.28,.022],
 englishHorn:[.20,105,-2.0,5.0,24,.070,.14,.017],pedalSteel:[.50,95,-2.5,4.8,30,.085,.26,.021],
 bassClarinet:[-.26,80,-2.4,4.6,30,.085,.18,.018],feltPiano:[-.18,85,-2.8,4.6,28,.075,.22,.019]
};
const profiles=Object.freeze(Object.fromEntries(Object.entries(raw).map(([name,v])=>[name,Object.freeze({name,pan:v[0],hpf:v[1],boxDb:v[2],harshQ:v[3],compAttackMs:v[4],compRelease:v[5],roomSend:v[6],preDelay:v[7],boxHz:310,boxQ:1.8,harshHz:3150,harshDb:-2.2,compThreshold:-18,compRatio:2.2})])));
const ID={nylon:'acousticGuitar',steel:'acousticGuitar',strumstick:'highStrungGuitar',eguitar:'electricGuitar',baritoneguitar:'baritoneGuitar',tenorsax:'tenorSax',mtgtenor:'tenorSax',mtgbari:'tenorSax',bearsax:'tenorSax',weresaxp:'altoSax',saxello:'sopranoSax',clarinet:'clarinet',trumpet:'trumpet',mutetpt:'trumpet',horn:'frenchHorn',vibes:'vibraphone',vibeshard:'vibraphone',vibesbow:'bowedVibraphone',bowedvibes:'bowedVibraphone',cello:'cello',strings:'atmosphericTexture',felt:'feltPiano',flugelhorn:'flugelhorn',englishhorn:'englishHorn',pedalsteel:'pedalSteel',bassclarinet:'bassClarinet'};
const MASTER=Object.freeze({
 1:Object.freeze({bands:[.039,.265,.106,.117,.137,.104,.075,.075,.077,.006],rms:-13.9,from:'Chartreux Noir; Come of Age'}),
 2:Object.freeze({bands:[.008,.062,.118,.313,.173,.150,.107,.042,.024,.003],rms:-21.5,from:'The Best Thing; Tightrope'}),
 3:Object.freeze({bands:[.021,.097,.196,.255,.097,.114,.092,.062,.059,.008],rms:-21.2,from:'Boogie Down Bordeaux; Clapping Hands; Hopeful; Waste Your Time'}),
 4:Object.freeze({bands:[.006,.015,.037,.151,.286,.430,.071,.003,.001,.000],rms:-26.5,from:'Hills of Idaho'})
});
const REF_HZ=[40,85,170,350,700,1400,2800,5600,11200,19000];
const STYLE_FAMILY={brooklyn:3,fingerpick:3,americana:3,folkrock:3,rockdrive:2,blues:3,stride:1,gypsy:1,ostinato:2,stringswell:2,minimal:2,ballad:2,ambient:2,modular:2,marimba:3,cooljazz:1,skank:1,bossa:3,chillhop:1,soul:1,neosoul:1,acidjazz:1,nudisco:1,synthwave:2,dreampop:2,postpunk:2,cyberpunk:1,dub:1,bedroomlofi:4,cinematic:2,chamber:2,folk:3,indie:3,drivepop:1,anthem:1,funk:1,electronic:1,house:1,deephouse:1,techno:1,trance:1,futurebass:1,dnb:1,downtempo:2,cine:2,pop:3,triad:3,modal:3,bright:1,strings:2,documentary:3,nocturne:2};
function familyForGenre(value){const s=norm(value);if(STYLE_FAMILY[s])return STYLE_FAMILY[s];if(/bedroomlofi|lofibedroom/.test(s))return 4;if(/stride|gypsy|cooljazz|skank|chillhop|soul|funk|acidjazz|nudisco|cyberpunk|dub|house|techno|trance|dnb|futurebass|electronic|drivepop|anthem/.test(s))return 1;if(/cinematic|chamber|ostinato|stringswell|minimal|ballad|ambient|modular|synthwave|dreampop|postpunk|nocturne|orchestral|classical|downtempo/.test(s))return 2;return 3}
function resolve(id,kind,role,source){
 const key=norm(id),k=norm(kind),r=norm(role);if(source==='sy')return null;let name=ID[key]||null;
 if(!name&&/flugel/.test(key))name='flugelhorn';if(!name&&/(bass)?clarinet/.test(key))name=/bass/.test(key)?'bassClarinet':'clarinet';
 if(!name&&/englishhorn/.test(key))name='englishHorn';if(!name&&/pedalsteel/.test(key))name='pedalSteel';
 if(!name&&/bowed.?vib|vibes.?bow/.test(key))name='bowedVibraphone';if(!name&&/soprano.*sax|saxsoprano/.test(key))name='sopranoSax';
 if(!name&&/alto.*sax|saxalto/.test(key))name='altoSax';if(!name&&/tenor.*sax|saxtenor|bari.*sax/.test(key))name='tenorSax';
 if(!name&&/cello/.test(key))name='cello';if(!name&&/trumpet/.test(key))name='trumpet';if(!name&&/french.?horn/.test(key))name='frenchHorn';
 if(!name&&/vibraphone/.test(key))name='vibraphone';if(!name&&/felt/.test(key))name='feltPiano';if(!name&&/strings/.test(key))name='atmosphericTexture';
 if(!name&&/^(drums|perc|percussion)$/.test(r))name='percussion';if(!name&&k==='guitar')name=/electric|eguitar/.test(key)?'electricGuitar':'acousticGuitar';
 if(!name&&k==='reed')name=/sax/.test(key)?'tenorSax':'clarinet';if(!name&&k==='brass')name=/trumpet|tpt/.test(key)?'trumpet':'frenchHorn';
 if(!name&&k==='mallet')name='vibraphone';if(!name&&k==='piano')name='feltPiano';if(!name&&/^(pad|pad2|ens)$/.test(r)&&source!=='sy')name='atmosphericTexture';
 return profiles[name]||null;
}
function apply(base,id,kind,role,source){
 const p=resolve(id,kind,role,source);if(!p)return null;const st={...base,eq:[...(base.eq||[])]};
 st.hpf=Math.max(Number(st.hpf)||0,p.hpf);st.eq.push(['p',p.boxHz,p.boxDb,p.boxQ],['p',p.harshHz,p.harshDb,p.harshQ]);
 const old=st.comp||[p.compThreshold,p.compRatio,p.compAttackMs/1000,p.compRelease];
 st.comp=[old[0]??p.compThreshold,old[1]??p.compRatio,(Number(old[2])||p.compAttackMs/1000)*.55+(p.compAttackMs/1000)*.45,(Number(old[3])||p.compRelease)*.55+p.compRelease*.45];
 st.pan=clamp((Number(st.pan)||0)*.72+p.pan*.28,-.9,.9);st.pre=Math.max(Number(st.pre)||0,p.preDelay);
 const v=st.verb||{t:'room',s:0};st.verb={...v,s:clamp((Number(v.s)||0)*.72+p.roomSend*.28,0,.6)};
 return{strip:st,profile:{name:p.name,source:'Resonance Studio v5/v6 instrument stage',hpfHz:p.hpf,box:{hz:p.boxHz,db:p.boxDb,q:p.boxQ},harsh:{hz:p.harshHz,db:p.harshDb,q:p.harshQ},compressor:{thresholdDb:st.comp[0],ratio:st.comp[1],attackMs:+(st.comp[2]*1000).toFixed(1),releaseSeconds:+st.comp[3].toFixed(3)},pan:+st.pan.toFixed(3),roomSend:+st.verb.s.toFixed(3),preDelaySeconds:+st.pre.toFixed(3)}};
}
function masterTarget(family,bands){const target=MASTER[family]||MASTER[3],dbs=target.bands.map(x=>10*Math.log10(Math.max(1e-5,x)));return bands.map(f=>{const hz=Math.max(REF_HZ[0],Math.min(REF_HZ.at(-1),f));let i=0;while(i<REF_HZ.length-2&&REF_HZ[i+1]<hz)i++;const u=Math.log(hz/REF_HZ[i])/Math.log(REF_HZ[i+1]/REF_HZ[i]);return dbs[i]+(dbs[i+1]-dbs[i])*clamp(u,0,1)})}
root.PBCInstrumentCalibration={version:1,profiles,masterFamilies:MASTER,styleFamily:STYLE_FAMILY,familyForGenre,resolve,apply,masterTarget};
})(typeof window==='object'?window:globalThis);