/* v2: coordinated lower voices; recorded instruments only. */
(function(root){
'use strict';
const pc=m=>((m%12)+12)%12,C=(x,a,b)=>Math.max(a,Math.min(b,x)),excluded=/^(bass|sub|drum|kick|snare|hat|cym|tom|perc|fx|mech|mine|harm)/;
function arrange(notes,{roles,INS,cAt,beatTime,o,L,bpm,poly,knowledge,primary,key}){
 const report={version:2,anchors:0,added:0,polyphonicNotes:0,independentPlayers:0,covered:0,doubleCovered:0,skippedRange:0,primary:null};if(o.mineOnly||o.song?.fullHarmony===0||o.song?.harm===0)return report;
 const name=n=>n.r?.name||'',muted=r=>o.ch?.[r.name]?.mute||o.ch?.[r.name.replace(/2$/,'')]?.mute,valid=n=>!n.skip&&!n.r?.fx&&!n.uni&&!n.sym&&Number.isFinite(n.m)&&n.dur>.055,cast=Object.values(roles).filter(r=>!r.fx&&!excluded.test(r.name)&&!muted(r)&&INS[r.id]);
 primary=primary||'lead';let line=notes.filter(n=>valid(n)&&name(n)===primary&&n.mel!==2&&!n.harmonyVoice&&!muted(n.r)).sort((a,b)=>a.t-b.t||b.m-a.m);
 if(!line.length)return report;line=line.filter((n,i)=>!i||n.t-line[i-1].t>.035);report.primary=primary;
 const parent=line[0].r,profile=root.PBCKnowledge?.blueprint(knowledge),w=knowledge?.pitchWeights||Array(12).fill(1/12),piano=/piano|keys|organ|guitar|harp|pluck/.test(parent.kind),lanes=[],prev=[null,null],added=[];
 function make(lane,m){const id='harm_'+parent.name+'_'+(lane+1);if(o.ch?.[id]?.mute)return null;const playable=r=>m>=INS[r.id][4]&&m<=INS[r.id][5];if(lanes[lane])return playable(lanes[lane])?lanes[lane]:null;
 const candidates=[parent,...cast.filter(r=>r!==parent)].filter(r=>playable(r)&&!(INS[r.id][2]==='sy'&&INS[parent.id][2]!=='sy'));candidates.sort((a,b)=>(a===parent?-100:a.kind===parent.kind?-15:/^(keys|pad)/.test(a.name)?-6:0)-(b===parent?-100:b.kind===parent.kind?-15:/^(keys|pad)/.test(b.name)?-6:0));const r=candidates[0];if(!r)return null;const i=INS[r.id],out={...r,name:id,reg:[i[4],Math.min(i[5],76)],drift:0,pan:lane?.12:-.12,harmv:1,harmonyParent:parent.name,harmonyLane:lane};roles[id]=out;lanes[lane]=out;report.independentPlayers++;return out}
 const overlapping=(a,b)=>a.t<b.t+b.dur-.025&&a.t+a.dur>b.t+.025;
 // Replace previously generated optional harmony beneath this tune; preserve written chordal accompaniment.
 for(let i=notes.length-1;i>=0;i--)if(notes[i].harmonyVoice&&notes[i].harmonyParent===primary&&!notes[i].opening&&!notes[i].sourceHarmony)notes.splice(i,1);
 for(let i=0;i<line.length;i++){const n=line[i],ch=cAt(n.B+1e-6),pcs=[...new Set(ch?.pcs?.map(pc)||[])];if(pcs.length<2)continue;report.anchors++;
 const a=n.t,b=Math.min(L,n.t+n.dur,line[i+1]?.t??L),available=b-a;if(available<.055)continue;const written=notes.filter(h=>h.sourceHarmony&&h.harmonyParent===primary&&h.m<=n.m-3&&h.t<n.t+n.dur*.8&&h.t+h.dur>n.t+n.dur*.12);if(new Set(written.map(h=>pc(h.m))).size>=2){report.covered++;report.doubleCovered++;continue}
 const ps=[];for(let m=n.m-3;m>=Math.max(34,n.m-25);m--)if(pcs.includes(pc(m))&&pc(m)!==pc(n.m))ps.push(m);
 const candidates=[];for(const hi of ps)for(const lo of ps){if(hi-lo<(lo<52?4:3)||pc(lo)===pc(hi))continue;
 const motion=(m,j)=>prev[j]==null?0:Math.abs(m-prev[j]),gap=n.m-hi,span=n.m-lo,rootBonus=pc(lo)===pc(ch.root??lo)?-.4:0,parallel=(j,m)=>i&&prev[j]!=null&&Math.sign(n.m-line[i-1].m)===Math.sign(m-prev[j])&&m!==prev[j]&&pc(n.m-m)===7&&pc(line[i-1].m-prev[j])===7?.8:0;
 const rootKey=Number.isFinite(key)?key:knowledge?.tonic??0,lowEnergy=(knowledge?.mix?.power?.[0]??0)+(knowledge?.mix?.power?.[1]??0),rank=.23*(motion(hi,0)+motion(lo,1))+.18*Math.abs(gap-5)+ .12*Math.abs(span-(11+3*lowEnergy))+.5*+(lo<43)+rootBonus+parallel(0,hi)+parallel(1,lo)-.5*(w[pc(hi-rootKey)]+w[pc(lo-rootKey)]);
 candidates.push({hi,lo,rank})}
 candidates.sort((a,b)=>a.rank-b.rank);let chosen=0;
 for(const pair of candidates){const ms=[pair.hi,pair.lo];if(ms.some((m,j)=>lanes[j]&&(m<INS[lanes[j].id][4]||m>INS[lanes[j].id][5])))continue;
 const rs=ms.map((m,j)=>make(j,m));if(rs.some(r=>!r))continue;
 for(let j=0;j<2;j++){const m=ms[j],r=rs[j],t=a+Math.min(.012+j*.006,available*.08),end=Math.min(b,L);let stop=end;for(let q=Math.floor(n.B*4+1e-7)/4+.25;q<n.B+(n.d||n.dur*bpm/60)-1e-6;q+=.25)if(!cAt(q+1e-6)?.pcs?.includes(pc(m))){stop=Math.min(stop,beatTime(q)-.005);break}if(stop-t<.045)continue;
 // Independent players share a phrase, not a pitch-shifted copy. Upper and lower voices each get their own level.
 const gain=(j?.72:.83)*(piano?1:.92),v=C(n.v*gain,.12,.78);added.push({r,m,B:n.B,d:Math.min(n.d||n.dur*bpm/60,(stop-t)*bpm/60),t,dur:stop-t,v,dt:0,sc:0,mel:2,harmonyVoice:1,harmonyParent:primary,harmonyAnchorMidi:n.m,harmonyLane:j,phraseId:n.phraseId,phraseEnd:n.phraseEnd,phrasePurpose:'coordinated lower chord voice',phraseFocus:(n.phraseFocus??.5)*.75,legato:n.legato,pan:j?.05:-.05,det:0});prev[j]=m;chosen++}
 break}
 if(chosen)report.covered++;if(chosen===2)report.doubleCovered++;if(!chosen)report.skippedRange++;
 }
 // If an existing accompaniment doubles the dedicated lower parts, leave a single distinct voice instead of masking it.
 for(const n of notes){if(!valid(n)||name(n)===primary||excluded.test(name(n))||n.harmonyVoice)continue;if(added.some(h=>overlapping(n,h)&&Math.abs(n.m-h.m)<=1))n.v*=.55;else if(line.some(h=>overlapping(n,h)&&n.m>=h.m-2))n.v*=.75}
 notes.push(...added);notes.sort((a,b)=>a.t-b.t||a.m-b.m);report.added=added.length;report.polyphonicNotes=added.filter(n=>n.r.id===parent.id&&poly?.(n.r.id)).length;report.coverage=report.covered/Math.max(1,report.anchors);report.doubleCoverage=report.doubleCovered/Math.max(1,report.anchors);return report;
}
root.PBCLowerHarmony={version:2,arrange};
})(typeof window==='object'?window:globalThis);
