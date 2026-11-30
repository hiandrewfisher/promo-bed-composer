import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# The riff is a figure, so it keeps its notes. Its rhythm cell was already fixed, but its root
# was re-chosen from each bar's chord, its shape alternated A/B every bar and every third bar
# was sequenced up a degree, so no bar ever came back: measured over 63 rated beds the riff
# part repeated the same pitches in 0.0% of its bars. Across 85 measured features the riff is
# the strongest single predictor of how the user rates a bed (rho +0.33) and its median score
# was zero -- the part that should carry the thing you remember was improvising.
#
# Now the root is chosen once for the whole span, by agreement with every chord the figure will
# actually meet, and the figure plays unchanged. Only the last bar of each four takes the B
# shape, so three statements in four are identical and the fourth answers them.
a=("function riff(r,B0,B1,o={}){const lr=near(key,r.reg[0]+2,r.reg[0],r.reg[0]+11),kc=Math.round(((r.reg[0]+r.reg[1])/2-2-lr)/12*5);\n"
   "  for(let bar=Math.floor(B0/4)*4;bar<B1;bar+=4){const bi=mod(Math.round(bar/4),4),shape=bi%2?hk.B:hk.A,seq=bi==2?1:0;\n"
   "   hk.cell.forEach(([oo,d],i)=>{const B=bar+oo;if(B<B0-1e-6||B>=B1-1e-6)return;const push=oo>=3.5,c=cAt(push?bar+4:bar);let kA=kc,bd=99;for(let k=kc-4;k<=kc+4;k++){const dd=Math.abs(k-kc)+(isCT(c,pm(k,lr))?0:9);if(dd<bd){bd=dd;kA=k}}let k=kA+shape[i%shape.length]+seq,m=pm(k,lr);\n"
   "    if((d>=1||Math.abs(mod(oo,2))<1e-6||push)&&!isCT(c,m)){for(const dk of[-1,1,-2,2])if(isCT(c,pm(k+dk,lr))){k+=dk;break}m=pm(k,lr)}while(m>r.reg[1])m-=12;while(m<r.reg[0])m+=12;\n")
need(a,'riff head')
s=s.replace(a,
 "function riff(r,B0,B1,o={}){const lr=near(key,r.reg[0]+2,r.reg[0],r.reg[0]+11),kc=Math.round(((r.reg[0]+r.reg[1])/2-2-lr)/12*5);\n"
 "  // one root for the whole figure: the transposition whose notes are chord tones under the\n"
 "  // most of the bars it will play over, with a pull toward the part's own register\n"
 "  let kA=kc,bestA=-1e9;const barsIn=[];for(let bar=Math.floor(B0/4)*4;bar<B1;bar+=4)barsIn.push(bar);\n"
 "  for(let k=kc-4;k<=kc+4;k++){let agree=0;\n"
 "   for(const bar of barsIn)for(let i=0;i<hk.cell.length;i++){const oo=hk.cell[i][0],B=bar+oo;\n"
 "    if(B<B0-1e-6||B>=B1-1e-6)continue;const c=cAt(oo>=3.5?bar+4:bar);\n"
 "    if(isCT(c,pm(k+hk.A[i%hk.A.length],lr)))agree++}\n"
 "   const v=agree-Math.abs(k-kc)*.5;if(v>bestA){bestA=v;kA=k}}\n"
 "  for(let bar=Math.floor(B0/4)*4;bar<B1;bar+=4){const bi=mod(Math.round(bar/4),4),shape=bi===3?hk.B:hk.A;\n"
 "   hk.cell.forEach(([oo,d],i)=>{const B=bar+oo;if(B<B0-1e-6||B>=B1-1e-6)return;const push=oo>=3.5;\n"
 "    let k=kA+shape[i%shape.length],m=pm(k,lr);while(m>r.reg[1])m-=12;while(m<r.reg[0])m+=12;\n")
io.open(p,'w',encoding='utf-8').write(s);print('patch87 ok')
