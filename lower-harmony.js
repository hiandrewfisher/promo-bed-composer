/* Independent recorded lower harmony ensemble; no pitch-shift chorus. */
(function(root){
'use strict';
const pc=m=>((m%12)+12)%12,C=(x,a,b)=>Math.max(a,Math.min(b,x)),fg=/^(lead|riff|counter|color|dbl)2?$/,support=/^(keys|pulse|pad)2?$/,mono=/^(reed|pipe|brass|bow|solo|bassU|bassE|synlead|synbass|acid|b808|stac)$/,excluded=/^(bass|sub|drum|kick|snare|hat|cym|tom|perc|fx|mech|mine|harm)/;
const overlap=(n,a,b)=>n.t<b-.025&&n.t+n.dur>a+.025,spacing=m=>m<55?4:3;
function arrange(notes,{roles,INS,cAt,beatTime,o,L,bpm,poly}){
 const report={version:1,anchors:0,added:0,independentPlayers:0,polyphonicNotes:0,byRole:{},skippedRange:0,shortenedAtChord:0,retainedExisting:0};
 if(o.mineOnly||o.solo||o.song?.fullHarmony===0||o.song?.harm===0)return report;
 const original=notes.filter(n=>!n.skip&&!n.r.fx&&Number.isFinite(n.m)&&n.dur>.06),added=[],history=new Map(),lanes=new Map();
 const playable=(r,m)=>{const I=INS[r.id];return !!I&&m>=I[4]&&m<=I[5]},isPoly=r=>!mono.test(r.kind)&&poly(r.id),muted=r=>o.ch?.[r.name]?.mute||o.ch?.[r.name.replace(/2$/,'')]?.mute;
 const active=(a,b)=>original.concat(added).filter(n=>overlap(n,a,b));
 const cast=Object.values(roles).filter(r=>!r.fx&&!excluded.test(r.name)&&!muted(r)&&INS[r.id]);
 const priority=n=>n.mel===1?0:fg.test(n.r.name)?1:2;
 const grouped=new Map();
 for(const n of original){if(excluded.test(n.r.name)||muted(n.r)||n.uni||n.sym||n.halo||n.fill||n.mel===2||!(fg.test(n.r.name)||support.test(n.r.name)||n.mel===1)||n.dur<.13||n.v<.12)continue;const k=n.r.name+'|'+Math.round(n.B*16),old=grouped.get(k);if(!old||n.m>old.m)grouped.set(k,n)}
 const ordered=[...grouped.values()].sort((a,b)=>priority(a)-priority(b)||a.t-b.t||b.m-a.m),limit=Math.min(240,Math.max(12,Math.ceil(ordered.length*1.6)));
 function player(n,m,lane,a,b){
  const parent=n.r,key=parent.name+'|'+lane,old=lanes.get(key);
  if(isPoly(parent)&&playable(parent,m)&&!active(a,b).some(x=>x.r===parent&&x.m===m))return {r:parent,poly:true};
  if(old)return playable(old,m)&&!muted(old)&&!added.some(x=>x.r===old&&overlap(x,a,b))?{r:old,poly:false}:null;
  if(lanes.size>=6)return null;
  const candidates=[parent,...cast.filter(r=>r!==parent)].filter(r=>playable(r,m)&&!muted(r)&&!(INS[r.id][2]==='sy'&&INS[parent.id][2]!=='sy'));
  const cost=r=>r===parent?-100:(r.kind===parent.kind?-15:0)+(support.test(r.name)?-6:0);
  candidates.sort((x,y)=>cost(x)-cost(y));const src=candidates[0];if(!src)return null;
  const name='harm_'+parent.name+'_'+(lane+1);if(o.ch?.[name]?.mute)return null;
  const I=INS[src.id],r={...src,name,reg:[I[4],Math.min(I[5],72)],drift:0,pan:0,harmv:1,harmonyParent:parent.name,harmonyLane:lane};
  return {r,poly:false,key};
 }
 function bound(n,m){
  let end=Math.min(L,n.t+n.dur),B=n.B,until=B+Math.max(.05,n.d||n.dur*bpm/60);
  for(let q=Math.floor(B*4+1e-7)/4+.25;q<until-1e-6;q+=.25)if(!cAt(q+1e-6)?.pcs?.includes(pc(m))){const e=beatTime(q);if(Number.isFinite(e))end=Math.min(end,e-.012);break}
  return end;
 }
 function parallel(old,lead,m){if(!old)return 0;const a=pc(old.lead-old.m),b=pc(lead-m),dl=lead-old.lead,dh=m-old.m;return dl&&dh&&Math.sign(dl)===Math.sign(dh)&&a===b&&(a===0||a===7)?18:0}
 for(const n of ordered){
  if(added.length>=limit)break;
  const pcs=[...new Set((cAt(n.B+1e-6)?.pcs||[]).map(pc))];if(pcs.length<2)continue;
  const duration=n.dur,primary=priority(n)===0,front=priority(n)<2,a=n.t,b=Math.min(L,n.t+duration);
  if(b-a<.13)continue;
  const at=active(a,Math.min(b,a+Math.max(.08,Math.min(.22,duration*.55))));
  const same=at.filter(x=>x.r===n.r&&x.m!==n.m),existing=at.filter(x=>x!==n&&x.m<=n.m-3&&pcs.includes(pc(x.m))&&(x.r===n.r||x.r.harmonyParent===n.r.name||x.mel===2&&primary));
  const have=new Set(existing.map(x=>pc(x.m))),goal=front?(duration>=.24?2:1):(duration>=.38&&same.length===0?2:1);
  if(have.size>=goal){report.retainedExisting++;continue}
  if(!front&&at.some(x=>priority(x)<2&&x.mel!==2&&x.r!==n.r&&x.dur>.18&&x.v>.25)&&at.length>=6)continue;
  report.anchors++;
  const prev=history.get(n.r.name)||[],chosen=[],used=new Set([pc(n.m),...have]);
  for(let lane=0;lane<goal-have.size;lane++){
   const cs=[],floor=front?45:48,ceiling=Math.min(72,n.m-3);
   for(let m=ceiling;m>=Math.max(floor,n.m-21);m--){
    if(!pcs.includes(pc(m))||used.has(pc(m))||n.m-m<spacing(m)||chosen.some(x=>Math.abs(x-m)<spacing(Math.min(x,m))))continue;
    if(chosen.length&&m>=chosen.at(-1)-spacing(m))continue;
    const end=bound(n,m),t=n.t+.009+lane*.007;if(end-t<.085)continue;
    const here=active(t,end);
    if(here.some(x=>x!==n&&(x.m===m||Math.abs(x.m-m)===1||Math.abs(x.m-m)===2&&Math.min(x.m,m)<55)))continue;
    if(here.filter(x=>x.harmonyVoice).length>=3||here.length>=11)continue;
    const old=prev[lane],d=n.m-m,move=old?Math.abs(m-old.m):Math.abs(d-(lane?10:4));
    const consonance=({3:0,4:0,5:1.2,7:1.5,8:.3,9:.3,10:2.1,12:2.4,15:1,16:1,17:1.8,19:2.4,20:1.6,21:1.6})[d]??3;
    cs.push({m,t,end,cost:consonance+.32*move+.09*Math.abs(d-(lane?10:4))+parallel(old,n.m,m)+(here.some(x=>pc(x.m)===pc(m))?1.2:0)+(m<50?1.3:0)})
   }
   cs.sort((x,y)=>x.cost-y.cost||y.m-x.m);
   let fit=null,p=null;for(const x of cs){p=player(n,x.m,lane,x.t,x.end);if(p){fit=x;break}}
   if(!fit){report.skippedRange++;continue}
   if(p.key){roles[p.r.name]=p.r;lanes.set(p.key,p.r);report.independentPlayers++}
   const {m,t,end}=fit,r=p.r,vel=C(n.v*(front?(lane?.52:.68):(lane?.45:.57)),.045,.58);
   added.push({r,m,B:n.B,d:Math.min(n.d||duration*bpm/60,(end-n.t)*bpm/60),t,dur:end-t,v:vel,dt:0,sc:0,mel:primary?2:0,harmonyVoice:1,harmonyParent:n.r.name,harmonyAnchorMidi:n.m,harmonyLane:lane,phraseFocus:.25,pan:lane?.07:-.07,det:lane?1.1:-1.2});
   if(end<b-.02)report.shortenedAtChord++;chosen.push(m);used.add(pc(m));prev[lane]={m,lead:n.m};report.added++;report.polyphonicNotes+=+p.poly;report.byRole[n.r.name]=(report.byRole[n.r.name]||0)+1;
  }
  history.set(n.r.name,prev);
 }
 notes.push(...added);notes.sort((a,b)=>a.t-b.t||a.m-b.m);return report;
}
root.PBCLowerHarmony={version:1,arrange};
})(typeof window==='object'?window:globalThis);