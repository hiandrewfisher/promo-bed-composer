import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def rep(old,new,label):
    global s
    if s.count(old)!=1: print('ANCHOR %s x%d'%(label,s.count(old)));sys.exit(1)
    s=s.replace(old,new)
# GFIT is a union: the lead genre's families plus every family of every other genre that owns
# a part in the bed, which in a blend is nearly everything. It is the right pool for weighting
# and the wrong one for permission, so the circus families are judged against a strict pool --
# the families the blended genres themselves declare, and nothing borrowed.
rep("let GFIT=null,GSIG=null;","let GFIT=null,GSIG=null,GSTRICT=null;",'GFIT decl')
rep("const fs=new Set();for(const k of ks)for(const f of(GFAM[k]||[]))fs.add(f);GFIT=fs.size?fs:null;",
    "const fs=new Set();for(const k of ks)for(const f of(GFAM[k]||[]))fs.add(f);GFIT=fs.size?fs:null;"
    "{const st=new Set(),bl=Object.entries(o.blend||{[o.genre]:1}).filter(([k,v])=>v>0).map(([k])=>k);"
    "for(const k of (bl.length?bl:[o.genre]))for(const f of(GFAM[k]||[]))st.add(f);GSTRICT=st.size?st:null}",'GFIT build')
rep("||!GFIT||GFIT.has(FAMOF(x))","||!GSTRICT||GSTRICT.has(FAMOF(x))",'realAuto gate')
io.open(p,'w',encoding='utf-8').write(s);print('patch106 ok')
