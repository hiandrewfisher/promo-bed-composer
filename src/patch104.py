import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
a="\n\nconst notes=ev.map(e=>{"
if s.count(a)!=1: print('ANCHOR notes x%d'%s.count(a));sys.exit(1)
# A glockenspiel or xylophone tracking the tune note for note at the octave is the single most
# recognisable cartoon gesture in an arrangement. The mallet keeps its part but stops shadowing
# the melody: a note that lands with a melody note on the same pitch class moves to another
# tone of the chord, and if the chord offers none it steps aside.
ins = """
  {const BELLF=new Set(['mallet','kalimba','harpsi','steeldrum','vibes']);
   const tl=ev.filter(e=>e.mel===1&&e.m!=null&&!e.uni&&!e.sym);
   if(tl.length>=4){const drop=new Set();let moved=0;
    for(const e of ev){if(e.m==null||!e.r||e.r.fx||e.mel===1||e.uni||e.sym)continue;
     if(!BELLF.has(FAMOF(e.r.id)))continue;
     const hit=tl.find(m=>Math.abs(m.B-e.B)<.07&&mod(e.m-m.m,12)===0);if(!hit)continue;
     const ch=cAt(e.B),lo=(INS[e.r.id]||[])[4]??0,hi=(INS[e.r.id]||[])[5]??127;let alt=null;
     if(ch&&ch.pcs)for(const dd of [3,4,-3,-4,5,7,-5,8,9]){const m2=e.m+dd;
      if(m2<lo||m2>hi)continue;if(mod(m2-hit.m,12)===0)continue;if(!ch.pcs.includes(mod(m2,12)))continue;alt=m2;break}
     if(alt!=null){e.m=alt;moved++}else drop.add(e)}
    if(drop.size)for(let i=ev.length-1;i>=0;i--)if(drop.has(ev[i]))ev.splice(i,1);
    if(moved||drop.size)XP.bellShadow={moved,removed:drop.size};}}
"""
s=s.replace(a,ins+a)
v='window.PBC_VERSION="v209";'
if s.count(v)!=1: print('version x%d'%s.count(v));sys.exit(1)
s=s.replace(v,'window.PBC_VERSION="v210";')
io.open(p,'w',encoding='utf-8').write(s);print('patch104 ok')
