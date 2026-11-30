import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
a="GN=S.n||'';REAL_ELECTRONIC=electronicPolicy(o);AVOID=o.avoidIns||{};"
if s.count(a)!=1: print('ANCHOR GN x%d'%s.count(a));sys.exit(1)
# Every instrument the active genres name in their own bands, so a genre that asks for an
# electric piano, an analog pad or a synth bass is allowed to cast one.
ins = ("GN=S.n||'';REAL_ELECTRONIC=electronicPolicy(o);"
       "GENREINS=new Set();{const ws=Object.entries(o.blend||{[o.genre]:1}).filter(([k,v])=>v>0);"
       "for(const [gk] of (ws.length?ws:[[o.genre]])){const g=G[gk];if(!g)continue;"
       "for(const b of (g.bands||[]))for(const rn in b)for(const x of (b[rn]||[]))if(INS[x])GENREINS.add(x);"
       "for(const rn in (g.roles||{}))for(const x of ((g.roles[rn]||{}).ins||[]))if(INS[x])GENREINS.add(x)}}"
       "AVOID=o.avoidIns||{};")
s=s.replace(a,ins)
io.open(p,'w',encoding='utf-8').write(s);print('patch96 ok')
