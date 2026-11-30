import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)
a="""   if(tl.length>=6){const ms=tl.map(e=>e.m).sort((a,b)=>a-b);let guard=0;
    while(guard<2&&ms[ms.length>>1]-12*guard>67){
     const nk=guard+1,okAll=tl.every(e=>{const lw=(INS[e.r.id]||[])[4];return e.m-12*nk>=Math.max(Number.isFinite(lw)?lw:40,40)});
     if(!okAll)break;guard=nk}"""
need(a,'guard loop')
b="""   if(tl.length>=6){const ms=tl.map(e=>e.m).sort((a,b)=>a-b),med0=ms[ms.length>>1];let guard=0;
    // The read itself lives in C3-C5, so the tune aims for the top of that band and just above
    // it -- around F4-G4 -- where it is clear of the voice without turning shrill. Dropping an
    // octave is only worth it if it lands closer to that than staying put, and never below B3.
    const want=66,fits=k=>tl.every(e=>{const lw=(INS[e.r.id]||[])[4];return e.m-12*k>=Math.max(Number.isFinite(lw)?lw:40,40)});
    for(let k=1;k<=2;k++){const m2=med0-12*k;if(m2<59)break;if(!fits(k))break;
     if(Math.abs(m2-want)<Math.abs(med0-12*guard-want))guard=k}"""
s=s.replace(a,b)
io.open(p,'w',encoding='utf-8').write(s);print('patch93 ok')
