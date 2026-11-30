import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# v199: surrogate round robin (patch72). The version string is what the page
# header and every ratings export report, so it moves with any change to
# rendered audio — otherwise an export cannot be told apart from a v198 one.
a='window.PBC_VERSION="v198";window.PBC_BUILT="2026-11-29";'
need(a,'version')
s=s.replace(a,'window.PBC_VERSION="v199";window.PBC_BUILT="2026-11-29";')
io.open(p,'w',encoding='utf-8').write(s);print('patch73 ok')
