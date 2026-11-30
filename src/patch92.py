import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)
a="\n  {const tune=ev.filter(e=>e.mel===1&&e.m!=null&&e.r&&!e.r.fx)"
need(a,'harmony pass')
ins = """
  // The tune sings where a voice would. "Too high pitch and whiny" was the standing
  // complaint, and the per-instrument placement above only guarantees the line is playable,
  // not that it sits in the register a singer would choose. If the tune's median still sits
  // above A4 and every note has an octave of room left on its own instrument, the whole line
  // drops an octave together -- line, not note, so the shape survives. The harmony pass that
  // follows then refits beneath it.
  {const tl=ev.filter(e=>e.mel===1&&e.m!=null&&e.r&&!e.r.fx&&!e.uni&&!e.sym);
   if(tl.length>=6){const ms=tl.map(e=>e.m).sort((a,b)=>a-b);let guard=0;
    while(guard<2&&ms[ms.length>>1]-12*guard>67){
     const nk=guard+1,okAll=tl.every(e=>{const lw=(INS[e.r.id]||[])[4];return e.m-12*nk>=Math.max(Number.isFinite(lw)?lw:40,40)});
     if(!okAll)break;guard=nk}
   if(guard){for(const e of tl)e.m-=12*guard;
    for(const e of ev)if(e.mel===2&&e.m!=null&&e.r&&!e.r.fx){const lw=(INS[e.r.id]||[])[4];if(e.m-12*guard>=Math.max(Number.isFinite(lw)?lw:40,40))e.m-=12*guard}
    XP.tuneGuard={octaves:guard,median:ms[ms.length>>1]-12*guard}}}}"""
s=s.replace(a,ins+a)
io.open(p,'w',encoding='utf-8').write(s);print('patch92 ok')
