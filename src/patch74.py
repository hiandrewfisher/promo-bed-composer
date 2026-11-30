import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# Every bed needs a tune. e639887 made the traditional-source filter absolute
# for non-folk genres and added a blanket Bach/Handel/chorale rejection;
# 7637599 then removed the try-count escape hatches and changed the fallback
# from `return last` to `return null`. The library is 86% traditional and 9%
# Bach-family, so 147 of 5,503 tunes (2.7%) pass for a non-folk genre, and the
# recently-used memory exhausts those first. Measured: 38 of 40 consecutive
# soul/funk/pop/dub/jazz/cinematic beds were composed with no source at all,
# which is why the v198 export has a median of 7 melody notes per bed against
# 37-66 in every earlier export. The preference stays; the null does not: when
# no preferred tune is drawn, the best candidate seen is used, straight meter
# first, then outside the Bach family.
a=("if(straight&&odd)continue;if(trad&&pS<1)continue;"
   "if(!FOLKG.has(gk)&&!/^(baroque|church|cellosolo|classicalguitar)$/.test(gk||'')"
   "&&/bach|handel|vivaldi|palestrina|chorale/i.test((pc.composer||'')+' '+(pc.title||'')) )continue;"
   "return pc}return null}")
need(a,'pickPiece filters')
s=s.replace(a,
   "const bachOut=!FOLKG.has(gk)&&!/^(baroque|church|cellosolo|classicalguitar)$/.test(gk||'')"
   "&&/bach|handel|vivaldi|palestrina|chorale/i.test((pc.composer||'')+' '+(pc.title||''));"
   "if(!(straight&&odd)&&!(trad&&pS<1)&&!bachOut)return pc;"
   "const fs=(straight&&odd?0:4)+(bachOut?0:2)+(trad?0:1);if(fs>fbS){fbS=fs;fb=pc}"
   "}return fb||last}")
a2="pS=!gk||FOLKG.has(gk)?1:0;let last=null;"
need(a2,'pickPiece state')
s=s.replace(a2,"pS=!gk||FOLKG.has(gk)?1:0;let last=null,fb=null,fbS=-1;")
io.open(p,'w',encoding='utf-8').write(s);print('patch74 ok')
