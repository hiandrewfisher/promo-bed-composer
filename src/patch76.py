import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# Every melody gets its harmony. The harmony line was written only for melody
# notes after the lift (unless underFull >= .75; beds use .69) and only for
# notes a beat or longer, then played only from the end of the read. With the
# read covering most of a bed, the tune had no harmony at all. Now every melody
# note of half a beat or more gets a chord tone a third or sixth below it,
# under the voice as well -- tuneLine already softens anything under the read
# -- and once the voice ends, held notes open into two-part harmony with a
# second chord tone below the first, played by a third part when there is one.
a=("const harm=[];if(F<.95)for(const m of mel){if((m.B<liftBar&&underFull<.75)||m.d<1)continue;"
   "const ct=ctOf(chAt(m.B));for(const dk of[-2,-5]){const r2=fromDeg(deg(m.rel)+dk);"
   "if(ct.includes(mod(r2,12))){harm.push({B:m.B,d:m.d,rel:r2});break}}}")
need(a,'harm build')
s=s.replace(a,
   "const harm=[];if(F<.95)for(const m of mel){if(m.d<.5)continue;const ct=ctOf(chAt(m.B));let r1=null;"
   "for(const dk of[-2,-5]){const r2=fromDeg(deg(m.rel)+dk);if(ct.includes(mod(r2,12))){r1=r2;break}}if(r1==null)continue;"
   "harm.push({B:m.B,d:m.d,rel:r1});"
   "if(m.B>=liftBar&&m.d>=.75)for(const dk of[-2,-3]){const r3=fromDeg(deg(r1)+dk);"
   "if(ct.includes(mod(r3,12))&&mod(r3-r1,12)!==0&&mod(r3-m.rel,12)!==0){harm.push({B:m.B,d:m.d,rel:r3,v2:1});break}}}")

b=("const second=cands.find(r=>r!==player);if(player&&second&&SP.harm.length)"
   "tuneLine(second,SP.harm.filter(n=>n.B>=postB-1||underFull>=.75&&retain(n.B,14)),{v:.4,mel:2})")
need(b,'harm play')
s=s.replace(b,
   "const second=cands.find(r=>r!==player),third=cands.find(r=>r!==player&&r!==second);"
   "if(player&&second&&SP.harm.length){tuneLine(second,SP.harm.filter(n=>!n.v2),{v:.4,mel:2});"
   "const h2=SP.harm.filter(n=>n.v2);if(h2.length)tuneLine(third||second,h2,{v:.34,mel:2,up:-4})}")
io.open(p,'w',encoding='utf-8').write(s);print('patch76 ok')
