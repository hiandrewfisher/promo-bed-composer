import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)
a="""     if(run>4){for(let k=i+4;k<=j;k++){const e=L[k];if(e.opening||e.hk)continue;
       // keep the strong half-beats, let the rest go and hand their time to the note before
       if(Math.abs(mod(e.B,1))>1e-6&&Math.abs(mod(e.B,1)-.5)>1e-6||((k-i)&1)===1&&run>6){drop.add(e);thinned++;
        for(let q=k-1;q>=i;q--)if(!drop.has(L[q])){L[q].d=Math.max(L[q].d,Math.min(e.B+e.d-L[q].B,2));break}}}}"""
need(a,'breathe drop')
b="""     if(run>4){const weak=B=>Math.abs(mod(B,1))>1e-6&&Math.abs(mod(B,1)-.5)>1e-6?0:Math.abs(mod(B,1))<1e-6?2:1;
      // Which notes go: the ones off the beat first, and among those the highest. The runs the
      // ratings called whiny were high as well as fast, so shaving a run's peaks answers both;
      // the surviving note before each gap is lengthened, so the line sings instead of stuttering.
      const cands=[];for(let k=i+2;k<=j;k++){const e=L[k];if(!e.opening&&!e.hk)cands.push([k,e])}
      cands.sort((x,y)=>weak(x[1].B)-weak(y[1].B)||y[1].m-x[1].m);
      for(const [k,e] of cands.slice(0,Math.max(0,run-4))){drop.add(e);thinned++;
       for(let q=k-1;q>=i;q--)if(!drop.has(L[q])){L[q].d=Math.max(L[q].d,Math.min(e.B+e.d-L[q].B,2));break}}}"""
s=s.replace(a,b)
io.open(p,'w',encoding='utf-8').write(s);print('patch91 ok')
