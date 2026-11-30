import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def rep(old,new,label):
    global s
    if s.count(old)!=1: print('ANCHOR %s x%d'%(label,s.count(old)));sys.exit(1)
    s=s.replace(old,new)

# channel strips for the two harmony voices: the tune's own register, a little darker and
# wider than the tune, panned either side of it, sharing the hall the tune sits in
rep(" fx:{lvl:.42,pan:0,hpf:60,verb:{t:'hall',s:.35},pre:.02},",
    " harm:{lvl:.5,pan:-.22,spread:.35,hpf:110,eq:[['p',3000,-1.5,1],['hs',9000,-1]],comp:[-21,2,.02,.22],sat:.05,verb:{t:'hall',s:.3},pre:.022,width:3},\n"
    " harm2:{lvl:.42,pan:.26,spread:.35,hpf:110,eq:[['p',3000,-2,1],['hs',9000,-1.5]],comp:[-21,2,.02,.22],sat:.05,verb:{t:'hall',s:.34},pre:.026,width:4},\n"
    " fx:{lvl:.42,pan:0,hpf:60,verb:{t:'hall',s:.35},pre:.02},",'STRIP fx')

# ---- every melody note is harmonised, and every melody note has a chord under it ----
# Only 23% of melody notes carried any harmony at all, and a harmonised note got a single
# third below it. A melody needs to be harmonised throughout and in more than one voice, and
# it needs a chord sounding underneath: two harmony voices of the tune's own instrument, both
# on chord tones below the tune, and enough of the chord sounding at that moment that the
# harmony is a chord rather than a bare interval. Both voices sit under the tune, so the tune
# stays the top line and stays the thing you hear.
a="\n  {const tune=ev.filter(e=>e.mel===1&&e.m!=null&&e.r&&!e.r.fx),drop=new Set();"
ins = """
  if((o.song||{}).fullHarmony??1){const T=ev.filter(e=>e.mel===1&&e.m!=null&&e.r&&!e.r.fx&&!e.uni&&!e.sym).sort((x,y)=>x.B-y.B);
   if(T.length){const lead0=T[0].r;
    const mk=nm=>{if(roles[nm])return roles[nm];const r2={...lead0,name:nm,drift:(lead0.drift||0)+(nm=='harm'?-6:8),harmv:1};roles[nm]=r2;return r2};
    const HV=[mk('harm'),mk('harm2')],HARM=['keys','pulse','pad','pad2'].map(n=>roles[n]).filter(Boolean);
    const lo0=(INS[lead0.id]||[])[4]??40;
    let v2=0,cn=0;
    for(const n of T){const ch=cAt(n.B);if(!ch||!ch.pcs||!ch.pcs.length)continue;
     let have=ev.reduce((a,e)=>a+(e.mel===2&&e.m!=null&&Math.abs(e.B-n.B)<.13?1:0),0);
     for(let vi=0;vi<2&&have<2;vi++){const want=vi?8:3,r=HV[vi];let best=null;
      for(let dd=want;dd<=want+4;dd++){const m=n.m-dd;if(m>=lo0&&ch.pcs.includes(mod(m,12))){best=m;break}}
      if(best==null)for(let dd=want-1;dd>=3;dd--){const m=n.m-dd;if(m>=lo0&&ch.pcs.includes(mod(m,12))){best=m;break}}
      if(best==null)continue;
      if(ev.some(e=>e.r===r&&e.m===best&&Math.abs(e.B-n.B)<.06))continue;
      ev.push({r,B:n.B,d:n.d,m:best,v:clamp(n.v*(vi?.30:.36),.05,1),dt:(n.dt||0)+(vi?6:-5),sc:0,mel:2});have++;v2++}
     // the chord under the note: three of its tones must actually be sounding
     const pcs=new Set();for(const e of ev){if(e===n||e.m==null||!e.r||e.r.fx||e.uni||e.sym||e.mel===1)continue;if(e.B<=n.B+.08&&e.B+e.d>n.B+.02)pcs.add(mod(e.m,12))}
     if(pcs.size<3&&HARM.length){const r=HARM[0],rl=INS[r.id]||[],rlo=rl[4]??40,rhi=rl[5]??90,top=Math.min(n.m-3,rhi);
      for(const pc of ch.pcs){if(pcs.size>=3)break;if(pcs.has(pc))continue;
       let m=null;for(let k=top;k>=rlo;k--)if(mod(k,12)===pc){m=k;break}
       if(m==null)continue;
       if(ev.some(e=>e.r===r&&e.m===m&&Math.abs(e.B-n.B)<.06))continue;
       ev.push({r,B:n.B,d:Math.max(n.d,1),m,v:clamp(n.v*.22,.05,1),dt:(n.dt||0)+4,sc:0,mel:0,chordFill:1});pcs.add(pc);cn++}}}
    meta.fullHarmony={tuneNotes:T.length,harmonyVoices:v2,chordNotes:cn};}}
"""
rep(a,ins+a,'harmony insert')
v='window.PBC_VERSION="v208";'
rep(v,'window.PBC_VERSION="v209";','version')
io.open(p,'w',encoding='utf-8').write(s);print('patch100 ok')
