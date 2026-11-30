import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

a="\n window.PBCProducer.direct(ev,XP,o);"
need(a,'direct')

ins = """  // Phrases breathe. The ratings called the melody "whiny and annoying" more than anything
  // else, and that tag is not pitch: beds tagged whiny average 20.2 consecutive-note runs
  // against 3.7 for the rest (d=+1.65, the largest effect in 350 ratings). A tune that never
  // stops running has no phrase, so nothing is memorable and the ear hears noodling.
  // A singer breathes. After four notes at an eighth or faster the line thins to its strong
  // beats and the last note of a long run is lengthened into a rest, so the phrase lands.
  {const MELR=/^(lead|counter|riff|dbl)2?$/,byR=new Map();
   for(const e of ev){if(!e.r||e.r.fx||e.uni||e.sym||!MELR.test(e.r.name)||e.m==null)continue;if(!byR.has(e.r))byR.set(e.r,[]);byR.get(e.r).push(e)}
   const drop=new Set();let thinned=0,rests=0;
   for(const [r,list] of byR){const L=list.slice().sort((a,b)=>a.B-b.B);
    let i=0;while(i<L.length){let j=i;while(j+1<L.length&&L[j+1].B-L[j].B<=.55+1e-6&&L[j+1].B-L[j].B>1e-6)j++;
     const run=j-i+1;
     if(run>4){for(let k=i+4;k<=j;k++){const e=L[k];if(e.opening||e.hk)continue;
       // keep the strong half-beats, let the rest go and hand their time to the note before
       if(Math.abs(mod(e.B,1))>1e-6&&Math.abs(mod(e.B,1)-.5)>1e-6||((k-i)&1)===1&&run>6){drop.add(e);thinned++;
        for(let q=k-1;q>=i;q--)if(!drop.has(L[q])){L[q].d=Math.max(L[q].d,Math.min(e.B+e.d-L[q].B,2));break}}}}
     if(run>=6){const last=L[j];if(!last.opening&&!last.hk){last.d=Math.min(Math.max(last.d,.9),2.2);rests++}}
     i=j+1}}
   if(drop.size)for(let i=ev.length-1;i>=0;i--)if(drop.has(ev[i]))ev.splice(i,1);
   XP.breathe={thinned,phraseEnds:rests};}
"""
s=s.replace(a,"\n"+ins+" window.PBCProducer.direct(ev,XP,o);")
io.open(p,'w',encoding='utf-8').write(s);print('patch89 ok')
