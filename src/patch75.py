import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# A melody is written in a range, not folded into one. The previous guard
# dropped any single note above a cap by an octave, so a phrase leapt down in
# the middle and back up: the tune lost its shape while staying high. Now each
# line is placed whole, the way an arranger transposes a part: the lead and the
# parts that harmonize it (counter, dbl) move together by octaves until the
# line sits in the instrument's singing range -- warm sustained sounds centre
# near G4 and top out at D5, keys and plucks near B4 / G5, mallets near G5 / C6
# -- never below the instrument's lowest note and never down into the speaking
# voice. Then the accompaniment goes under it: keys, pulse and pads that sit
# above the melody move down an octave at a time, because a tune with chords
# ringing over it is buried whatever its level. Only an isolated peak that is
# still over the old cap is folded note by note.
a=("  for(const e of ev){if(e.m==null||!e.r||e.r.fx)continue;const nm=e.r.name.replace(/2$/,''),ux=o.ch&&(o.ch[e.r.name]||o.ch[nm]);"
   "if(ux&&ux.oct)e.m+=12*ux.oct;if(!SGt||(ux&&ux.oct>0)||/bass|sub/.test(nm))continue;")
need(a,'register loop head')
s=s.replace(a,
 "  for(const e of ev){if(e.m==null||!e.r||e.r.fx)continue;const nm=e.r.name.replace(/2$/,''),ux=o.ch&&(o.ch[e.r.name]||o.ch[nm]);if(ux&&ux.oct)e.m+=12*ux.oct}\n"
 "  const WARM=/^(bow|solo|ens|reed|pipe|brass|sax|horn|trumpet|trombone|voice|organ|synlead|synbrass|saw|synth|acid|harmonica|ss|rd|tb|epiano)$/,MALL=/^(mallet|bell|glock|vibes|synbell)$/,\n"
 "   userOct=e=>{const nm=e.r.name.replace(/2$/,''),ux=o.ch&&(o.ch[e.r.name]||o.ch[nm]);return !!(ux&&ux.oct)},\n"
 "   lineOf=(nm,e)=>e&&e.mel===2||/^(lead|counter|dbl)$/.test(nm)?'mel':/^(riff|color)$/.test(nm)?nm:/^(keys|pulse|pad)$/.test(nm)?'acc:'+nm:null,\n"
 "   qs=a=>{const ms=a.map(e=>e.m).sort((x,y)=>x-y);return p=>ms[Math.min(ms.length-1,Math.max(0,Math.floor(p*ms.length)))]},placed={},lines=new Map();\n"
 "  for(const e of ev){if(e.m==null||!e.r||e.r.fx||userOct(e))continue;const f=lineOf(e.r.name.replace(/2$/,''),e);if(!f)continue;if(!lines.has(f))lines.set(f,[]);lines.get(f).push(e)}\n"
 "  if(SGt)for(const [f,arr] of lines){if(f.startsWith('acc:'))continue;\n"
 "   const own=arr.filter(e=>e.r.name.replace(/2$/,'')===(f==='mel'?'lead':f)),ref=own.length?own:arr,kind=ref[0].r.kind,\n"
 "    warm=WARM.test(kind)||BUZZ.has(kind),mall=MALL.test(kind),top=(mall?84:warm?74:79)+SGo,sweet=(mall?77:warm?67:71)+SGo,floorMed=f==='mel'?60:57,\n"
 "    q=qs(ref),med=q(.5),p90=q(.9),lo=Math.max(...arr.map(e=>(INS[e.r.id]||[])[4]??0));\n"
 "   let k=0;while((p90-12*k>top||med-12*k>sweet+2)&&med-12*(k+1)>=floorMed&&q(0)-12*(k+1)>=lo-2)k++;\n"
 "   if(k)for(const e of arr){e.m-=12*k;moved++}placed[f]={octaves:k,median:med-12*k,top:q(1)-12*k,limit:top}}\n"
 "  {const mel=lines.get('mel'),melMed=mel&&mel.length?qs(mel.filter(e=>e.r.name.replace(/2$/,'')==='lead').length?mel.filter(e=>e.r.name.replace(/2$/,'')==='lead'):mel)(.5):null;\n"
 "   if(SGt&&melMed!=null)for(const [f,arr] of lines){if(!f.startsWith('acc:'))continue;const q=qs(arr),lo=Math.max(...arr.map(e=>(INS[e.r.id]||[])[4]??0));let k=0;\n"
 "    while(q(.5)-12*k>melMed-2&&q(0)-12*(k+1)>=lo-2&&q(0)-12*(k+1)>=40)k++;if(k)for(const e of arr){e.m-=12*k;moved++}placed[f]={octaves:k,median:q(.5)-12*k,under:melMed}}}\n"
 "  {const tune=ev.filter(e=>e.mel===1&&e.m!=null&&e.r&&!e.r.fx),drop=new Set();let under=0,cut=0;\n"
 "   for(const h of ev){if(h.mel!==2||h.m==null||!h.r)continue;const at=tune.filter(x=>Math.abs(x.B-h.B)<.13);if(!at.length)continue;const t=at.reduce((a,b)=>b.m>a.m?b:a);const lo=(INS[h.r.id]||[])[4]??0;\n"
 "    while(h.m>=t.m-1&&h.m-12>=lo){h.m-=12;under++}while(t.m-h.m>12&&h.m+12<t.m-1)h.m+=12;if(h.m>=t.m-1){drop.add(h);cut++}}\n"
 "   for(let i=ev.length-1;i>=0;i--)if(drop.has(ev[i]))ev.splice(i,1);placed.harmony={movedUnder:under,removed:cut}}\n"
 "  for(const e of ev){if(e.m==null||!e.r||e.r.fx)continue;const nm=e.r.name.replace(/2$/,''),ux=o.ch&&(o.ch[e.r.name]||o.ch[nm]);"
 "if(!SGt||(ux&&ux.oct>0)||/bass|sub/.test(nm))continue;")
b="while(e.m>cap){e.m-=12;moved++}}meta.lowered=moved}"
need(b,'register loop tail')
s=s.replace(b,"while(e.m>cap){e.m-=12;moved++}}meta.lowered=moved;meta.placement=placed}")

# The tune is not given to an instrument that cannot sing it: piccolo, small
# ocarina, glockenspiel, tubular glockenspiel and wine glasses cannot play
# below D5, so as lead or counter they are always shrill. They stay available
# as colour.
c="*window.PBCSamplePerformance.cast(x,FAMOF(x),rn,INS[x]?.[2])"
need(c,'cast')
s=s.replace(c,c+"*(/^(lead|counter)$/.test(rn)&&(INS[x]?.[4]??0)>74?.03:1)")
io.open(p,'w',encoding='utf-8').write(s);print('patch75 ok')
