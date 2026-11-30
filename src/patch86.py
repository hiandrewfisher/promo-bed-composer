import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# The hook keeps its notes. place() ran every statement through fitNote(), which refits each
# note to that bar's chord, so the figure came back at different pitches every time: measured
# over 63 rated beds, 57% of bars reused a rhythm the part had already played and only 7.8%
# repeated the same pitches in the same places, while no whole-ensemble bar repeated at all.
# That is why 26 of those beds were tagged 'no hook' even though the contour did recur: a hook
# is a figure you hear again, not a shape that keeps being re-voiced.
#
# So the pitches are chosen once, for all the chords the figure will actually meet -- the note
# that is a chord tone under the most statements wins, with a pull toward the source's own note
# -- and then every statement plays those pitches unchanged. The figure returns as itself; the
# harmony underneath it moves. Form is AABA at the figure level: three literal statements for
# every variation, and only the last statement resolves to the tonic.
a=(" // the answer: the same rhythm, its second half moved by a step (sequence) and resolved\n"
   " const answer=hk.map(n=>({...n,rel:n.o>=hookLen/2?fromDeg(deg(n.rel)+(F>=.6?0:H.pick([-1,1,2]))):n.rel}));")
need(a,'answer')
s=s.replace(a,
 " const hookStarts=[];for(let at=0;at<bbB-2-1e-6;at+=hookLen)hookStarts.push(at);\n"
 " const fixPitch=(o,rel)=>{let best=rel,bs=-1e9;for(let k=-2;k<=2;k++){const cand=fromDeg(deg(rel)+k);let sc2=0;\n"
 "  for(const at of hookStarts){const B=at+o;if(B>=bbB-2-1e-6)continue;if(ctOf(chAt(B)).includes(mod(cand,12)))sc2++}\n"
 "  sc2-=Math.abs(k)*.34;if(sc2>bs){bs=sc2;best=cand}}return best};\n"
 " hk=hk.map(n=>({...n,rel:fixPitch(n.o,n.rel)}));\n"
 " // the variation changes only its tail, so even it opens with the figure the ear already knows\n"
 " const tail=Math.max(1,Math.min(2,hk.length-2));\n"
 " const answer=hk.map((n,i)=>i<hk.length-tail?n:({...n,rel:fromDeg(deg(n.rel)+(F>=.6?-1:H.pick([-2,-1,1])))}));\n"
 " // the figure as written: no refitting, so a statement is identical to the last one\n"
 " const placeFixed=(at,notes,ending)=>notes.map((n,i)=>{const B=at+n.o;let rel=n.rel;\n"
 "  if(ending&&i===notes.length-1){const ct=ctOf(chAt(B));let bb=rel,bd=99;\n"
 "   for(let k=-7;k<=7;k++){const r2=rel+k;if(mod(r2,12)==0||(ct.includes(mod(r2,12))&&mod(r2,12)==(isMin?3:4))){if(Math.abs(k)<bd){bd=Math.abs(k);bb=r2}}}rel=bb}\n"
 "  return{B,d:n.d,rel}});")
b=(" // the hook from the first downbeat to the cadence: statement, answer, statement, the answer sequenced up\n"
   " // a step -- a song from bar one, not a pad waiting for the read to finish\n"
   " {const raised=answer.map(n=>({...n,rel:n.o>=hookLen/2?fromDeg(deg(n.rel)+1):n.rel}));"
   "for(let at=0,k=0;at<bbB-2-1e-6;at+=hookLen,k++){const body=(k%4===3?raised:k%2?answer:hk).filter(n=>at+n.o<bbB-2-1e-6);"
   "const placed=place(at,body,k%2==1||at+hookLen>=bbB-2);for(const q of placed)q.hk=1;mel.push(...placed)}}")
need(b,'hook loop')
s=s.replace(b,
 " for(let at=0,k=0;at<bbB-2-1e-6;at+=hookLen,k++){const last=at+hookLen>=bbB-2-1e-6;\n"
 "  const body=(k%4===2?answer:hk).filter(n=>at+n.o<bbB-2-1e-6);\n"
 "  const placed=placeFixed(at,body,last);for(const q of placed)q.hk=1;mel.push(...placed)}")
io.open(p,'w',encoding='utf-8').write(s);print('patch86 ok')
