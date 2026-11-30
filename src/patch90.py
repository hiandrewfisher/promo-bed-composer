import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)
# Rotation must not recast the part. v204 let a part whose candidates were all
# recently used borrow from goodFor(role) -- every instrument the ROLE allows,
# which is how a role-appropriate but genre-wrong instrument got cast. "wrongins"
# is the worst-rated tag in 350 ratings (1.56 stars over 25 beds) and no acoustic
# measurement separates it from the rest, so it is idiom, not sound: the fix is to
# rotate within the instrument's own family -- the same instrument, a different
# recording -- and never across families.
a="pool=new Set([...goodFor(rn),...Object.keys(INS).filter(x=>fam.has(FAMOF(x)))]);"
need(a,'variety pool')
s=s.replace(a,"pool=new Set(Object.keys(INS).filter(x=>fam.has(FAMOF(x))));")
io.open(p,'w',encoding='utf-8').write(s);print('patch90 ok')
