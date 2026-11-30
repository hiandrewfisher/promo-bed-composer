import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
a="let ok=[...w].filter(([x])=>!NV.has(x)&&!used.has(x)&&INS[x][5]-INS[x][4]>=12&&Math.min(INS[x][5],reg[1]+12)-Math.max(INS[x][4],reg[0]-12)>=12);"
if s.count(a)!=1: print('ANCHOR ok x%d'%s.count(a));sys.exit(1)
# The never-set is built from the static instrument table, so an instrument added at load time
# -- a loud pipe organ, a zither, a bowed psaltery -- was never in it and walked past the gate;
# and a band belonging to a genre outside the blend can still put a fairground organ in the
# pool. The circus families are therefore judged here, where every candidate passes whatever
# route it arrived by, and only if dropping them leaves something to play.
ins = a + """{const keep=ok.filter(([x])=>!CIRCUSFAM.has(FAMOF(x))||GENREINS.has(x)||(GSTRICT&&GSTRICT.has(FAMOF(x))));
  if(keep.length)ok=keep}"""
s=s.replace(a,ins)
io.open(p,'w',encoding='utf-8').write(s);print('patch107 ok')
