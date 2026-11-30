import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# The hook starts at the first downbeat and runs to the cadence. Under the read
# the melody used to be a held-note reduction of the source (one note per two
# beats), the hook only appeared as fragments in the read's pauses, and the full
# statement and answer waited for the lift -- which, with the read ending a beat
# before the bed (v202 export), never came: 38 of 40 beds never repeated their
# hook. Now: statement, answer, statement, the answer sequenced up a step, from
# bar one, so every bed is a song from the downbeat. tuneLine still softens what
# sits under the voice, but no longer deletes hook notes that overlap speech --
# that cut the tune into pieces.
a0=" // in the read's pauses: the head of the hook, as an answer to the voice\n"
i=s.find(a0);need(a0,'pauses comment')
b0=" // the lift: statement and answer, as long as there is room before the cadence\n"
j=s.find(b0,i);assert j>i
tail=" for(let at=liftBar,k=0;at<bbB-2-1e-6;at+=hookLen,k++){const body=(k%2?answer:hk).filter(n=>at+n.o<bbB-2-1e-6);mel.push(...place(at,body,k%2==1||at+hookLen>=bbB-2))}"
k=s.find(tail,j);assert k==j+len(b0),'lift loop not where expected'
new=(" // the hook from the first downbeat to the cadence: statement, answer, statement, the answer sequenced up\n"
     " // a step -- a song from bar one, not a pad waiting for the read to finish\n"
     " {const raised=answer.map(n=>({...n,rel:n.o>=hookLen/2?fromDeg(deg(n.rel)+1):n.rel}));"
     "for(let at=0,k=0;at<bbB-2-1e-6;at+=hookLen,k++){const body=(k%4===3?raised:k%2?answer:hk).filter(n=>at+n.o<bbB-2-1e-6);"
     "const placed=place(at,body,k%2==1||at+hookLen>=bbB-2);for(const q of placed)q.hk=1;mel.push(...placed)}}")
s=s[:i]+new+s[k+len(tail):]

c="if(!n.sim&&vA(n.B)>.55&&n.d<2&&!retain(n.B,13))continue}"
need(c,'tuneLine voice cut')
s=s.replace(c,"if(!n.sim&&!n.hk&&vA(n.B)>.55&&n.d<2&&!retain(n.B,13))continue}")
v='window.PBC_VERSION="v202";'
need(v,'version')
s=s.replace(v,'window.PBC_VERSION="v203";')
io.open(p,'w',encoding='utf-8').write(s);print('patch81 ok')
