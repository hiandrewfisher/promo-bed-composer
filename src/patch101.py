import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
a="\n window.PBCProducer.direct(ev,XP,o);"
if s.count(a)!=1: print('ANCHOR direct x%d'%s.count(a));sys.exit(1)
ins = """
 // Last word on harmony. The pass that harmonises the tune runs before the register,
 // mosquito and chord-cleanup passes, and those move and remove notes afterwards, so a note
 // harmonised twice could end up with one voice or none. This runs after all of them and
 // tops up whatever is still short: every melody note ends with two chord tones sounding
 // beneath it, and a chord of at least three tones underneath that.
 if((o.song||{}).fullHarmony??1){const T=ev.filter(e=>e.mel===1&&e.m!=null&&e.r&&!e.r.fx&&!e.uni&&!e.sym);
  if(T.length){const H1=roles.harm,H2=roles.harm2,KY=['keys','pulse','pad','pad2'].map(n=>roles[n]).filter(Boolean);
   const low=r=>((INS[r.id]||[])[4]??40);let top=0,tc=0;
   for(const n of T){const ch=cAt(n.B);if(!ch||!ch.pcs||!ch.pcs.length)continue;
    const below=[];for(const e of ev){if(e===e.r&&0)continue;
     if(e!==n&&e.m!=null&&e.r&&!e.r.fx&&!e.uni&&!e.sym&&e.m<n.m&&Math.abs(e.B-n.B)<.13&&e.B+e.d>n.B+.02)below.push(e)}
    const seen=new Set(below.map(e=>e.m));let need=2-below.filter(e=>e.mel===2||e.m>=n.m-16).length;
    if(need>0){const cands=[];
     for(const pref of[3,4,8,9,5,7,10,12]){const m=n.m-pref;if(ch.pcs.includes(mod(m,12))&&!seen.has(m))cands.push(m)}
     for(let dd=3;dd<=18&&cands.length<6;dd++){const m=n.m-dd;if(ch.pcs.includes(mod(m,12))&&!seen.has(m)&&!cands.includes(m))cands.push(m)}
     for(const m of cands){if(need<=0)break;
      let r=null;for(const cand of [H1,H2,...KY]){if(cand&&m>=low(cand)){r=cand;break}}
      if(!r)continue;if(ev.some(e=>e.r===r&&e.m===m&&Math.abs(e.B-n.B)<.06))continue;
      ev.push({r,B:n.B,d:n.d,m,v:clamp(n.v*(need>1?.34:.29),.05,1),dt:(n.dt||0)+(need>1?-5:6),sc:0,mel:2});
      seen.add(m);need--;top++}}
    // and a chord of three tones under the note
    const pcs=new Set();for(const e of ev){if(e===n||e.m==null||!e.r||e.r.fx||e.uni||e.sym||e.mel===1)continue;if(e.B<=n.B+.08&&e.B+e.d>n.B+.02)pcs.add(mod(e.m,12))}
    if(pcs.size<3&&KY.length){const r=KY[0],rl=INS[r.id]||[],rlo=rl[4]??40,rhi=Math.min(rl[5]??90,n.m-3);
     for(const pc of ch.pcs){if(pcs.size>=3)break;if(pcs.has(pc))continue;
      let m=null;for(let k=rhi;k>=rlo;k--)if(mod(k,12)===pc){m=k;break}
      if(m==null)continue;if(ev.some(e=>e.r===r&&e.m===m&&Math.abs(e.B-n.B)<.06))continue;
      ev.push({r,B:n.B,d:Math.max(n.d,1),m,v:clamp(n.v*.2,.05,1),dt:(n.dt||0)+4,sc:0,mel:0,chordFill:1});pcs.add(pc);tc++}}}
   XP.harmonyTopUp={voices:top,chordNotes:tc};}}
"""
s=s.replace(a,ins+a)
io.open(p,'w',encoding='utf-8').write(s);print('patch101 ok')
