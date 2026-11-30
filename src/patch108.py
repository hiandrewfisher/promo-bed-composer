import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
a="const why=x=>{WHY[rn]={source:SRC[x],"
if s.count(a)!=1: print('ANCHOR why x%d'%s.count(a));sys.exit(1)
# Every pick leaves this function, by whichever of its branches found one, so the circus
# families are judged here and nowhere else: a fairground organ, harpsichord, banjo, thumb
# piano or steel drum chosen for a genre that declares none of them is swapped for the
# strongest candidate that is not one. If the pool holds nothing else, the pick stands --
# an instrument is better than a silent part -- and the trace records the substitution.
ins = """const why=x=>{if(CIRCUSFAM.has(FAMOF(x))&&!GENREINS.has(x)&&!(GSTRICT&&GSTRICT.has(FAMOF(x)))){
  const sub=ok.filter(([y])=>!CIRCUSFAM.has(FAMOF(y))).sort((p,q)=>q[1]-p[1])[0];
  if(sub){SRC[sub[0]]=(SRC[sub[0]]||'')+' (replacing '+x+': its family is not in this genre)';x=sub[0]}}
 WHY[rn]={source:SRC[x],"""
s=s.replace(a,ins)
io.open(p,'w',encoding='utf-8').write(s);print('patch108 ok')
