import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)
# Hushed indie folk (procedural-math.js profile 'hushedfolk'): which instrument
# families play each part -- fingerpicked acoustic guitar for keys and pulse,
# strings and soft brass for the swells, upright bass, the tune on guitar,
# piano, solo strings or brass.
a="campfire:{keys:['acguitar'],pulse:['acguitar'],lead:['acguitar','kalimba','mallet','folkpluck','eguitar']},"
need(a,'family table')
s=s.replace(a,"hushedfolk:{keys:['acguitar'],pulse:['acguitar'],pad:['strings','brass','glass'],lead:['acguitar','piano','strsolo','brass','folkpluck'],counter:['brass','strings','strsolo'],bass:['upright','bowbass']},"+a)
for old,new in [('sample-performance.js?v=5','sample-performance.js?v=6'),('procedural-math.js?v=3','procedural-math.js?v=4'),('window.PBC_VERSION="v203";','window.PBC_VERSION="v204";')]:
    need(old,old);s=s.replace(old,new)
# Variety: the band lineup was penalised only x0.8 per recent use of each of its
# instruments while single instruments get x0.35, so the same curated lineups --
# and their instruments -- kept winning (black_twang on 12 of 40 keys parts).
b="const bandW=S.bands.map(b=>{let v=1;for(const k in b)for(const x of b[k])v*=Math.pow(.8,AVOID[x]||0);return v});"
need(b,'band weight')
s=s.replace(b,"const bandW=S.bands.map(b=>{let v=1;for(const k in b)for(const x of b[k])v*=Math.pow(.45,AVOID[x]||0);return v});")
# growly_clean was force-added to every electric-bass candidate list; it is
# held back now, and the forced line goes.
c="if(base.some(x=>FAMOF(x)==='ebass')&&!base.includes('growly_clean'))base=base.concat('growly_clean');"
need(c,'growly injection')
s=s.replace(c,'')
# When a part's style filters leave one or two candidates and they were used in
# recent beds, the recent-use penalty had nothing to choose against: one keys
# candidate was cast in 13 of 40 consecutive beds. Bring in the rest of that
# instrument family (same style, other recordings) so the penalty can rotate it.
d="if(!ok.length)return null;const acoustic=!/EDM|House|Techno|Trance|Synthwave|Synth-Pop|Dubstep|Chiptune|Electronic|Future Bass|Drum & Bass/i.test(GN),counts={};"
need(d,'final pick')
s=s.replace(d,"if(!ok.length)return null;if(ok.length<=2&&ok.some(([x])=>(AVOID[x]||0)>=1)){const fam=new Set(ok.map(([x])=>FAMOF(x))),ws=ok.map(o=>o[1]).sort((a,b)=>a-b),w0=ws[ws.length>>1]*.6,pool=new Set([...goodFor(rn),...Object.keys(INS).filter(x=>fam.has(FAMOF(x)))]);for(const x of pool){if(!INS[x]||ok.some(o=>o[0]===x)||used.has(x)||!realAuto(x)||isWind(x)||misfit(x,rn)||!(INS[x][5]-INS[x][4]>=12&&Math.min(INS[x][5],reg[1]+12)-Math.max(INS[x][4],reg[0]-12)>=12))continue;SRC[x]='variety: role alternative';ok.push([x,w0*Math.pow(.35,AVOID[x]||0)])}}"+d[len("if(!ok.length)return null;"):])
# The melody line is placed by the tune's own instrument. patch75 took the
# lowest playable note of every part in the melody group -- harmony included --
# so a harmony on xylophone (lowest note F4) kept the whole tune from moving
# down. Now the lead's range decides; a harmony note left below its own
# instrument goes up an octave, and the harmony-under-the-tune pass that follows
# keeps it beneath the tune or removes it.
e="q=qs(ref),med=q(.5),p90=q(.9),lo=Math.max(...arr.map(e=>(INS[e.r.id]||[])[4]??0));"
need(e,'placement range')
s=s.replace(e,"q=qs(ref),med=q(.5),p90=q(.9),lo=Math.max(...ref.map(e=>(INS[e.r.id]||[])[4]??0));")
f="if(k)for(const e of arr){e.m-=12*k;moved++}placed[f]={octaves:k,median:med-12*k,top:q(1)-12*k,limit:top}}"
need(f,'placement shift')
s=s.replace(f,"if(k)for(const e of arr){e.m-=12*k;moved++;const lw=(INS[e.r.id]||[])[4];while(Number.isFinite(lw)&&e.m<lw)e.m+=12}placed[f]={octaves:k,median:med-12*k,top:q(1)-12*k,limit:top}}")
io.open(p,'w',encoding='utf-8').write(s);print('patch82 ok')
