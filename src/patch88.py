import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# Thinning under the read repeats with the figure instead of punching a new hole every bar.
# retain() is a hash of the absolute beat, so the riff, the counter and the melody kept a
# different subset of their notes in every bar: the figure was generated correctly and then
# perforated at random. That is what left the riff repeating its exact notes in 0.0% of bars
# and the melody in 1.6%, while the keys -- which are never thinned -- managed 22%.
# Keyed to the position inside a one-bar (riff, counter) or two-bar (melody) cycle, the same
# notes drop out of every repetition, so the part stays as light under the voice as before and
# the figure comes back as itself.
a="retain=(B,salt,base=0)=>{const h=Math.imul(Math.round(B*16)+1,0x9e3779b1)^Math.imul(salt+1,0x85ebca6b)^(o.seed>>>0);"
need(a,'retain')
s=s.replace(a,"retain=(B,salt,base=0,cycle=0)=>{const q=cycle?mod(Math.round(B*16),Math.round(cycle*16)):Math.round(B*16);const h=Math.imul(q+1,0x9e3779b1)^Math.imul(salt+1,0x85ebca6b)^(o.seed>>>0);")

b="if(r.name=='lead'||r.name=='color')return st!='voice'||retain(B,11);"
need(b,'gate lead')
s=s.replace(b,"if(r.name=='lead'||r.name=='color')return st!='voice'||retain(B,11,0,8);")
c="if(st=='voice'&&!r.keep&&(r.name=='riff'||r.name=='counter'))return retain(B,12);"
need(c,'gate riff')
s=s.replace(c,"if(st=='voice'&&!r.keep&&(r.name=='riff'||r.name=='counter'))return retain(B,12,0,4);")
d="if(!n.sim&&!n.hk&&vA(n.B)>.55&&n.d<2&&!retain(n.B,13))continue}"
need(d,'tuneLine thin')
s=s.replace(d,"if(!n.sim&&!n.hk&&vA(n.B)>.55&&n.d<2&&!retain(n.B,13,0,8))continue}")
e="SP.harm.filter(n=>!n.v2)"
need(e,'harm filter')
v='window.PBC_VERSION="v205";'
need(v,'version')
s=s.replace(v,'window.PBC_VERSION="v206";')
io.open(p,'w',encoding='utf-8').write(s);print('patch88 ok')
