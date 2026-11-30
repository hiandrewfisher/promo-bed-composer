import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)
# The reasons panel could never open: the row hides it unless t.showWhy, and
# setStars set showWhy=false with nothing anywhere setting it true. Rating a
# bed opens its reasons again, so buried / whiny / no hook can be tagged; that
# is why the v198 export's reasonTally was empty.
a="t.ratedAt=v?Date.now():null;t.showWhy=false;if(v)snapshotRating(t)}"
need(a,'setStars')
s=s.replace(a,"t.ratedAt=v?Date.now():null;t.showWhy=v>0;if(v)snapshotRating(t)}")
v='window.PBC_VERSION="v201";'
need(v,'version')
s=s.replace(v,'window.PBC_VERSION="v202";')
io.open(p,'w',encoding='utf-8').write(s);print('patch80 ok')
