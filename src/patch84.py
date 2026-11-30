import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# The deep banks are served by their own published SFZ programs instead of a transcribed
# map of one URL per pitch. The .sfz is the instrument's real structure, and the parts the
# transcription could not carry are exactly the parts that make a sampled instrument sound
# played: Meta Piano's four layers crossfade equal-power over 16 velocity steps rather than
# switching; Meta Nylon and Steel hold the same pitch on several strings, so repeating a
# note draws a different recording; Growlybass has four takes in every one of its four
# dynamics, where the map used take 1 of each. A fetch that fails leaves the transcribed
# map in place, so a bed still renders offline, and the trace records which served it.
a="function deepBank(name){const m=name.match(/^(.*)-(\\d+)$/);if(!m)throw assetError(name,'invalid layer');const pack=m[1],v=+m[2],urls={};"
need(a,'deepBank head')
s=s.replace(a,
 "const SFZSRC={'meta-piano':'systems/instruments/meta-piano/meta-piano.sfz',"
 "'meta-nylon-guitar':'systems/instruments/meta-nylon-guitar/meta-nylon-guitar.sfz',"
 "'meta-steel-guitar':'systems/instruments/meta-steel-guitar/meta-steel-guitar.sfz',"
 "'growly-clean':'growlybass_clean.sfz'};\n"
 " const SFZROOT=p=>p==='growly-clean'?'https://raw.githubusercontent.com/sfzinstruments/karoryfer.growlybass/master/'"
 ":'https://raw.githubusercontent.com/facebookincubator/Meta-open-sound/main/';\n"
 " const SFZP=new Map(),SFZV=new Map();\n"
 " function deepPack(id){const I=INS[id];if(!I||I[2]!=='deep')return null;const m=String(Array.isArray(I[1])?I[1][0]:I[1]).match(/^(.*)-\\d+$/);const pk=m?m[1]:null;return pk&&SFZSRC[pk]?pk:null}\n"
 " async function sfzLoad(pack){if(SFZP.has(pack))return SFZP.get(pack);const url=SFZROOT(pack)+SFZSRC[pack];\n"
 "  let prog=null;try{const res=await fetch(url);if(res.ok){const txt=await res.text();\n"
 "   prog=window.PBCSfz.parse(txt,{basePath:url.slice(0,url.lastIndexOf('/'))});\n"
 "   if(!prog.regions.length||prog.partial)prog=null}}catch(e){prog=null}\n"
 "  SFZP.set(pack,prog);if(prog){const all=window.PBCSfz.variants(prog),wide=Math.max(...all.map(v=>v.keys.length));\n"
 "   SFZV.set(pack,{all,play:all.map((v,i)=>({v,i})).filter(x=>x.v.keys.length>=Math.min(12,wide*.5))})\n"
 "   console.log('[PromoMixer] SFZ '+pack+': '+JSON.stringify(window.PBCSfz.summary(prog)))}\n"
 "  else console.warn('[PromoMixer] SFZ unavailable for '+pack+', using the transcribed map');\n"
 "  return prog}\n"
 " // the variant for this note: the velocity window the SFZ itself declares, then a rotation\n"
 " // through every alternative that holds this pitch -- other takes, other strings\n"
 " function sfzSet(pack,n,rr){const V=SFZV.get(pack);if(!V)return null;const vel=Math.max(1,Math.min(127,Math.round(clamp(n.pressure?.force??n.v,.01,.999)*127)));\n"
 "  let c=V.play.filter(x=>x.v.urls[n.m]&&vel>=x.v.lovel&&vel<=x.v.hivel);\n"
 "  if(!c.length)c=V.play.filter(x=>x.v.urls[n.m]);\n"
 "  if(!c.length)return null;\n"
 "  const k='sfz|'+pack+'|'+n.r.name+'|'+n.m,t=((rr[k]??-1)+1)%c.length;rr[k]=t;\n"
 "  return pack+'-s'+(c[t].i+1)}\n"
 +a)
b="const pack=m[1],v=+m[2],urls={};"
need(b,'deepBank vars')
s=s.replace(b,"const pack=m[1],fromSfz=m[2]==='s',v=+m[3],urls={};"
 "if(fromSfz){const V=SFZV.get(pack),set=V&&V.all[v-1];if(!set)throw assetError(name,'SFZ variant unavailable');"
 "Object.assign(urls,set.urls);return{actual:'deep/'+name,keys:set.keys.slice(),urls,tune:{},sfz:true,"
 "credit:pack==='growly-clean'?DEEP_CREDITS.growly:DEEP_CREDITS.meta}}")
b2="const m=name.match(/^(.*)-(\\d+)$/);"
need(b2,'deepBank regex')
s=s.replace(b2,"const m=name.match(/^(.*)-(s?)(\\d+)$/);")

c="function deepSet(n,rr){const v=clamp(n.pressure?.force??n.v,.01,.999),id=n.r.id;"
need(c,'deepSet head')
s=s.replace(c,"function deepSet(n,rr){const v=clamp(n.pressure?.force??n.v,.01,.999),id=n.r.id;"
 "{const pk=deepPack(id);if(pk){const set=sfzSet(pk,n,rr);if(set){n.sfz=1;return set}}}")

# the packs this bed needs, read from their .sfz before any note is assigned a sample
d="const sets=new Map(),extraCount={},lastLayer={},roleForce={},deepRR={};"
need(d,'sets decl')
s=s.replace(d,"{const packs=new Set();for(const n of c.notes){if(n.skip||n.r.fx)continue;const pk=deepPack(n.r.id);if(pk)packs.add(pk)}"
 "if(packs.size){onStep&&onStep('Reading '+packs.size+' SFZ program'+(packs.size>1?'s':''));await Promise.all([...packs].map(sfzLoad))}}\n "+d)

# the note trace says which program and region served the note
e="layerRequested:n.layerSample?.id||null,"
need(e,'trace fields')
s=s.replace(e,"sfz:n.sfz?{program:(n.bk||'').replace(/^deep\\//,''),variant:+(String(n.bk||'').match(/-(\\d+)$/)||[0,0])[1]}:null,"+e)
io.open(p,'w',encoding='utf-8').write(s);print('patch84 ok')
