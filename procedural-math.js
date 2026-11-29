/* PBC procedural composition laboratory. Original symbolic material only.
 * Tunable mathematical priors, not measured genre statistics.
 * The renderer, actual banks, existing production intelligence and ratings remain authoritative.
 */
(function(root){
'use strict';
const C=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),pc=x=>((x%12)+12)%12,avg=a=>a.length?a.reduce((s,v)=>s+v,0)/a.length:0;
const SCALES={maj:[0,2,4,5,7,9,11],min:[0,2,3,5,7,8,10],harm:[0,2,3,5,7,8,11],dor:[0,2,3,5,7,9,10],mix:[0,2,4,5,7,9,10],phr:[0,1,3,5,7,8,10],lyd:[0,2,4,6,7,9,11],pent:[0,2,4,7,9],mpent:[0,3,5,7,10],blues:[0,3,5,6,7,10],whole:[0,2,4,6,8,10],bebop:[0,2,4,5,7,9,10,11]};
const rows=[
['baroque','Baroque','baroque',60,150,'maj min harm','counterpoint','motor',.68,.12,.55,.18],
['classicalera','Classical','classicalera',70,160,'maj min','development','periodic',.62,.20,.50,.22],
['romantic','Romantic','romantic',50,135,'min harm maj','leitmotif','swell',.50,.24,.78,.12],
['impressionist','Impressionism','impressionist',45,110,'whole pent lyd dor','planing','floating',.65,.16,.72,.08],
['minimalism','Minimalism','minimalism',75,155,'maj dor min','phase','ostinato',.90,.06,.50,.08],
['cinematic','Orchestral cinematic','cinematic',45,145,'min maj harm dor','leitmotif','swell',.72,.16,.85,.28],
['ambient','Ambient','ambient',40,85,'pent lyd dor min','texture','sparse',.90,.08,.70,.02],
['folk','Traditional folk','folk',65,140,'maj dor mix min','call','drone',.70,.14,.48,.18],
['bluesdelta','Delta blues','bluesdelta',55,120,'blues mpent','blues','alternating',.72,.18,.55,.18],
['chicagoblues','Chicago electric blues','chicagoblues',75,140,'blues mpent mix','blues','backbeat',.70,.20,.55,.58],
['americana','Country and Americana','americana',70,145,'maj mix pent','walkdown','alternating',.68,.17,.55,.35],
['jazz','Jazz and swing','jazz',75,220,'maj dor mix min','jazz','walking',.52,.25,.58,.42],
['bebop','Bebop','bebop',150,280,'bebop dor harm blues','enclosure','walking',.46,.26,.70,.55],
['jazzfusion','Jazz-funk','jazzfusion',85,125,'dor mix blues','vamp','funk',.82,.18,.62,.70],
['bossa','Bossa nova','bossa',90,150,'maj dor min','jazz','bossa',.63,.13,.64,.40],
['gospelchoir','Gospel','gospelchoir',65,135,'maj mix pent','chordal','gospel',.64,.19,.88,.48],
['soul','Soul','soul',65,115,'maj dor mpent','call','laid',.66,.20,.78,.48],
['neosoulgroove','Contemporary R&B','neosoulgroove',60,115,'min dor maj','chordal','rnb',.72,.18,.76,.50],
['afrobeat','Afrobeat','afrobeat',90,130,'dor mix mpent','vamp','euclid',.88,.12,.50,.78],
['latinrock','Latin rock','salsa',90,145,'dor min mix','vamp','clave',.79,.16,.62,.72],
['reggae','Reggae','reggae',65,95,'maj mix dor','vamp','oneDrop',.84,.12,.48,.55],
['dubreggae','Dub','dubreggae',60,95,'min dor mix','texture','oneDrop',.90,.10,.54,.50],
['classicrock','Classic rock','drivepop',80,155,'mix maj mpent','riff','backbeat',.78,.15,.45,.64],
['bluesrock','Blues rock','funkrock',75,145,'blues mpent mix','riff','backbeat',.72,.20,.50,.62],
['hardrock','Hard rock','stadium',100,175,'mpent min mix','power','backbeat',.83,.13,.40,.78],
['heavymetal','Heavy metal','stadium',100,210,'min phr harm','power','gallop',.86,.14,.35,.88],
['progrock','Progressive rock','mathrock',65,170,'dor min lyd maj','development','odd',.60,.24,.70,.72],
['punkgrunge','Punk and grunge','garage',90,205,'min maj mpent','power','punk',.85,.10,.34,.80],
['indie','Alternative and indie rock','indie',75,155,'maj min dor mix lyd','development','indie',.66,.22,.62,.55],
['newwave','New wave','newwave',100,165,'maj min dor','arpeggio','backbeat',.82,.13,.45,.64],
['synthpop','Synth-pop','synthpop',95,145,'maj min dor','arpeggio','pulse',.88,.10,.52,.68],
['funk','Funk','funk',85,125,'dor mix blues','riff','funk',.82,.16,.52,.80],
['disco','Disco and nu-disco','disco',105,135,'maj dor mix min','vamp','disco',.88,.10,.55,.80],
['drivepop','Melodic pop','drivepop',75,145,'maj min pent','hook','pop',.74,.20,.65,.60],
['boombap','Hip-hop','boombap',65,105,'min dor blues','loop','break',.88,.12,.42,.65],
['house','House','house',115,130,'min dor maj','vamp','house',.90,.08,.54,.88],
['techno','Techno','techno',120,150,'min phr dor','phase','techno',.92,.08,.45,.92],
['dnb','Drum and bass','dnb',160,180,'min dor phr','loop','dnb',.86,.16,.52,.92],
['dubstep','Dubstep','dubstep',135,150,'min phr dor','riff','half',.76,.19,.50,.90],
['festivaledm','Festival EDM','uplifting',120,150,'maj min dor','hook','drop',.80,.16,.75,.90]
];
const PROFILES=Object.fromEntries(rows.map(([id,name,base,lo,hi,scales,motif,rhythm,persist,mutation,arc,drum])=>[id,{id,name,base,bpm:[lo,hi],scales:scales.split(' '),motif,rhythm,persist,mutation,arc,drum}]));
const IDS=rows.map(x=>x[0]);
const hash=(s,k)=>{let h=(s>>>0)^2166136261;for(const c of String(k))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0||1};
function rng(seed){let s=seed>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;return(s>>>0)/4294967296}}
const pick=(a,R)=>a[Math.floor(R()*a.length)],normal=R=>Math.sqrt(-2*Math.log(Math.max(1e-12,R())))*Math.cos(2*Math.PI*R());
function weighted(a,w,R){if(!a.length)return;const v=w.map(x=>Number.isFinite(x)?Math.max(0,x):0),sum=v.reduce((s,x)=>s+x,0);if(!sum)return pick(a,R);let n=R()*sum;for(let i=0;i<a.length;i++){n-=v[i];if(n<0)return a[i]}return a.at(-1)}
const soft=(a,q,R,t=.25)=>{if(!a.length)return;const w=a.map(q),m=Math.max(...w);return weighted(a,w.map(v=>Math.exp(C((v-m)/t,-50,0))),R)};
const logistic=x=>1/(1+Math.exp(-x));
const poisson=(l,R)=>{let k=0,p=1,L=Math.exp(-Math.max(0,l));do{k++;p*=Math.max(1e-12,R())}while(p>L&&k<64);return k-1};
const exponential=(l,R)=>-Math.log(Math.max(1e-12,1-R()))/l;
function gamma(a,R){if(a<1)return gamma(a+1,R)*Math.pow(Math.max(1e-12,R()),1/a);const d=a-1/3,c=1/Math.sqrt(9*d);for(let i=0;i<128;i++){const x=normal(R),v=(1+c*x)**3;if(v<=0)continue;const u=R();if(u<1-.0331*x**4||Math.log(Math.max(1e-12,u))<.5*x*x+d*(1-v+Math.log(v)))return d*v}return a}
function dirichlet(w,R,k=18){const g=w.map(x=>x>0?gamma(Math.max(.05,k*x),R):0),s=g.reduce((a,b)=>a+b,0);return g.map(x=>x/(s||1))}
function entropy(a){const f=new Map();for(const x of a)f.set(x,(f.get(x)||0)+1);return f.size<2?0:-[...f.values()].reduce((v,n)=>v+n/a.length*Math.log2(n/a.length),0)/Math.log2(f.size)}
function edit(a,b){if(!a.length&&!b.length)return 0;let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){const n=[i];for(let j=1;j<=b.length;j++)n[j]=Math.min(row[j]+1,n[j-1]+1,row[j-1]+(a[i-1]===b[j-1]?0:1));row=n}return row[b.length]/Math.max(1,a.length,b.length)}
const intervals=a=>a.slice(1).map((x,i)=>x-a[i]);
const sim=(a,b)=>1-edit(intervals(a),intervals(b));
const euclid=(k,n,phi,i)=>Math.floor((i+phi+1)*k/n)-Math.floor((i+phi)*k/n);
const arc=q=>Math.pow(Math.sin(Math.PI*C(q)),.85);
function transform(a,op){switch(op){case 'invert':return a.map(x=>-x);case 'retrograde':return a.slice().reverse();case 'fragment':return a.slice(0,Math.max(2,Math.ceil(a.length*.6)));case 'augment':return a.map(x=>Math.round(x*1.4));case 'sequence':return a.map(x=>x+2);case 'displace':return a.slice(1).concat(a[0]);default:return a.slice()}}
function install(G){for(const p of Object.values(PROFILES)){const g=G[p.base];if(!g)throw Error('Missing genre base '+p.base);if(!G[p.id])G[p.id]={...g,roles:{...g.roles},bands:g.bands.map(b=>({...b})),mix:{...g.mix},master:{...g.master},modes:{...g.modes},parent:p.base};G[p.id]={...G[p.id],n:p.name,bpm:p.bpm.slice(),d:p.name+' · '+p.motif+' / '+p.rhythm};}return IDS.map(id=>({id,name:PROFILES[id].name,desc:G[id].d}))}
function normalizeBlend(w){const out={};for(const [k,v] of Object.entries(w||{}))if(PROFILES[k]&&Number.isFinite(v)&&v>0)out[k]=v;return out}
function context(o,S){const R=rng(hash(o.seed,'math context')),w=normalizeBlend(o.blend),ids=Object.keys(w),sum=Object.values(w).reduce((a,b)=>a+b,0);const blend=ids.length?dirichlet(ids.map(k=>w[k]/sum),R):[],chosen=ids.length?weighted(ids,blend,R):PROFILES[o.genre]?o.genre:IDS.find(id=>PROFILES[id].name===S.n)||'drivepop';const slot=k=>PROFILES[S.slots?.[k]]||PROFILES[chosen],mel=slot('lead'),groove=slot('groove'),harm=slot('harm');return{chosen,mel,groove,harm,blend:Object.fromEntries(ids.map((id,i)=>[id,blend[i]])),I:C((o.song?.soul??o.emotion??1)/5),seed:o.seed>>>0}}
function candidates(r,INS,key,scale,ch){const lo=Math.max(0,r.reg?.[0]??0,INS[r.id]?.[4]??0),hi=Math.min(127,r.reg?.[1]??127,INS[r.id]?.[5]??127),a=[];for(let m=Math.ceil(lo);m<=Math.floor(hi);m++)if(scale.includes(pc(m-key))||ch?.pcs?.includes(pc(m)))a.push(m);return a}
const strong=b=>Math.abs(b-Math.round(b))<.04;
function cell(p,R,I){const L=weighted([3,4,5,6,8,12],[.16,.28,.16,.16,.18,.06],R),a=[0],steps=p.motif==='riff'||p.motif==='power'?[0,0,2,-2,3,-3,5,-5,7,-7]:[0,1,-1,2,-2,3,-3,5,-5];for(let i=1;i<L;i++)a.push(C(a.at(-1)+weighted(steps,steps.map(x=>Math.exp(-Math.abs(x)*(.30-.12*I))),R),-9,12));return a}
function pattern(p,slot,kick,prev,I,bar){
const n=((slot%16)+16)%16,b=n%4,beat=n%4===0,off=b===2;
switch(p.rhythm){
case 'motor':return .94;
case 'periodic':return beat?.88:off?.56:.14;
case 'swell':return beat?.50+.35*I:.08+.20*I;
case 'floating':return .32+.20*I;
case 'ostinato':return euclid(7,16,bar%3,n)?.9:.09;
case 'sparse':return .12+.20*I;
case 'drone':return n===0?.95:.06;
case 'alternating':return n%8===0?.95:b===0?.75:.12;
case 'walking':return beat?.98:.06;
case 'funk':return logistic(-1.1+2.5*kick+1.2*(off?1:0)-.8*prev);
case 'bossa':return [0,6,10,16,22,26,30].includes((bar%2)*16+n)?.93:.08;
case 'gospel':return beat?.85:off?.65:.18;
case 'laid':return beat?.75:off?.50:.15;
case 'rnb':return .12+.60*kick+.15*off;
case 'euclid':return euclid(7,16,bar%2,n)?.93:.08;
case 'clave':return [0,6,12,20,24].includes((bar%2)*16+n)?.96:.12;
case 'oneDrop':return n===8?.93:n===0?.40:off?.65:.14;
case 'backbeat':return beat?.9:off?.60:.15;
case 'gallop':return n%4===0||n%4>=2?.94:.22;
case 'odd':return euclid(5,14,0,slot%14)?.94:.10;
case 'punk':return n%2===0?.94:.20;
case 'indie':return euclid(5,16,bar%4,n)?.86:.15;
case 'pulse':return n%2===0?.95:.10;
case 'disco':return off?.96:beat?.80:.10;
case 'pop':return beat?.82:off?.55:.17;
case 'break':return [0,6,10,14].includes(n)?.90:.12;
case 'house':return off?.95:.12;
case 'techno':return euclid(9,16,0,n)?.94:.06;
case 'dnb':return [0,10,12].includes(n)?.95:.13;
case 'half':return [0,7,12].includes(n)?.94:.10;
case 'drop':return beat?.98:off?.80:.15;
default:return .5}}
function pitchScore(m,prev,last,goal,ch,key,p,beat,others){
const d=m-prev,ct=ch?.pcs?.includes(pc(m))?1:0,repeat=+(d===0),parallel=others.some(z=>z.prev!=null&&[0,7].includes(pc(prev-z.prev))&&pc(m-z.m)===pc(prev-z.prev)&&Math.sign(d)===Math.sign(z.m-z.prev)&&d!==0);
const clash=others.some(z=>[1,13].includes(Math.abs(m-z.m)));
let q=1.6*ct*(strong(beat)?1:.55)-.12*Math.abs(m-goal)-.055*Math.abs(d)-.10*repeat;
if(p.motif==='counterpoint')q-=parallel?3.5:0;
if(p.motif==='walking'||p.rhythm==='walking')q+=Math.abs(d)<=2?.6:-.45;
if(p.motif==='enclosure')q+=Math.abs(d)===1?.35:0;
if(p.motif==='power'||p.motif==='riff')q+=repeat?.32:0;
if(p.motif==='hook')q+=Math.abs(d)<=3?.35:0;
if(last!=null&&Math.abs(prev-last)>7&&Math.sign(d)===Math.sign(prev-last))q-=.8;
if(clash)q-=1.7;
return q}
function planLine(events,p,ctx,opts,R,otherEvents,report){
const {cAt,key,scale,INS,bbB,o}=opts,faith=C(o.faith??.6),r=events[0].r,lead=/^(lead|riff|counter|color)$/.test(r.name),bass=/^(bass|sub)$/.test(r.name);
if(!lead&&!bass)return;
const I=ctx.I,mutable=events.filter(e=>!e.opening&&!e.intentional&&!e.phraseEnd&&!e.focus&&!e.uni&&!e.sym&&!e.lad&&e.B>=0&&e.B+e.d<bbB-.75);
if(!mutable.length)return;
const motif=cell(p,R,I),scaleSet=pick(p.scales,R),localScale=SCALES[scaleSet].filter(x=>scale.includes(x));const sc=localScale.length>=5?localScale:scale;
let prev=events[0].m,last=prev,base=prev,priorBar=-1,op='repeat',barMotif=motif,step=0,changes=0;
const bins=new Map();for(const z of otherEvents){if(z.r===r||z.r.fx||z.uni||z.sym||z.B<0)continue;const k=Math.floor(z.B*2),a=bins.get(k)||[];if(a.length<20)a.push(z);bins.set(k,a)}
let prevOther=new Map();for(const e of events){const bar=Math.floor(e.B/4),ch=cAt(e.B);if(bar!==priorBar){priorBar=bar;step=0;const operators=['repeat','sequence','invert','retrograde','fragment','augment','displace'];op=weighted(operators,[p.persist,.25,.14,.08,.14,.10,.12],R);barMotif=transform(motif,op);report.transforms[op]=(report.transforms[op]||0)+1}
 const isMutable=mutable.includes(e);if(!isMutable){last=prev;prev=e.m;continue}
 const chance=(lead?.18+.60*(1-faith):.26+.42*(1-faith))*(.6+.4*I);
 if(R()>chance){last=prev;prev=e.m;step++;continue}
 const pool=candidates(r,INS,key,sc,ch);if(!pool.length)continue;
 const others=(bins.get(Math.floor(e.B*2))||[]).filter(z=>z.B<=e.B+.03&&z.B+z.d>e.B+.03).map(z=>({m:z.m,prev:prevOther.get(z.r.name)}));
 for(const z of bins.get(Math.floor(e.B*2))||[])prevOther.set(z.r.name,z.m);
 let goal=base+barMotif[step%barMotif.length];if(bass){goal=prev+(p.rhythm==='walking'?pick([-2,-1,1,2],R):p.motif==='walkdown'?-2:0);if(strong(e.B)&&Math.round(e.B)%4===0&&ch?.bass!=null)goal=pool.filter(m=>pc(m)===pc(ch.bass)).sort((a,b)=>Math.abs(a-prev)-Math.abs(b-prev))[0]??goal}
 if(p.motif==='hook'||p.motif==='leitmotif')goal+=Math.round(3*I*arc((e.B%8)/8));if(p.motif==='arpeggio'&&ch?.pcs?.length){const cs=pool.filter(m=>ch.pcs.includes(pc(m)));if(cs.length)goal=cs[step%cs.length]}
 const near=pool.filter(m=>Math.abs(m-e.m)<=9&&Math.abs(m-prev)<=12);if(!near.length)continue;
 // One-step lookahead penalizes dead ends and excessive leap continuation.
 const nx=events[events.indexOf(e)+1],score=m=>pitchScore(m,prev,last,goal,ch,key,p,e.B,others)-(nx?.m!=null?.025*Math.abs(nx.m-m):0);
 const m=soft(near,score,R,.32+.16*I);if(Number.isFinite(m)&&m!==e.m){e.m=m;changes++}last=prev;prev=e.m;step++}
 report.pitchChanges+=changes;report.motifs[r.name]={cell:motif,scale:scaleSet,technique:p.motif};
}
function rhythmize(ev,dr,ctx,opts,R,report){const p=ctx.groove,{bbB,o,group}=opts,I=ctx.I,faith=C(o.faith??.6),kick=new Set(dr.filter(d=>group[d.n]==='kick').map(d=>Math.round(d.B*4))),bins=new Set(ev.filter(e=>/^(bass|sub)$/.test(e.r.name)).map(e=>Math.round(e.B*4)));let lastBass=0;const roles=new Map();for(const e of ev){if(e.r.fx||e.uni||e.sym||e.opening||e.B<0||e.B+e.d>bbB-.5)continue;if(!roles.has(e.r))roles.set(e.r,[]);roles.get(e.r).push(e)}
 for(const [r,a] of roles){a.sort((x,y)=>x.B-y.B||x.m-y.m);let walk=0,phrase=-1,shift=0;const I0=I*(.35+.65*rng(hash(ctx.seed,r.name))());for(const e of a){const bar=Math.floor(e.B/4),n=Math.round(e.B*4),k=kick.has(n)?1:0,bass=/bass|sub/.test(r.name),rhythmic=/pulse|keys|bass|sub/.test(r.name);if(phrase!==bar){phrase=bar;shift=.65*shift+normal(R)*1.2}
 const pr=pattern(p,n,k,lastBass,I0,bar);if(bass)lastBass=1;
 const accent=strong(e.B)?1:.86,contour=arc((e.B%8)/8),tension=logistic(8*(e.B/Math.max(1,bbB)-.65));
 walk=.74*walk+normal(R)*1.1;
 const velocity=C(.91+.12*pr+.10*I0*(contour-.5)+.04*accent+.025*normal(R),.75,1.18);
 e.v=C(e.v*velocity,.025,1);
 // Correlated timing, no global tempo oscillation.
 e.dt=C((e.dt||0)+C(shift+walk,-5,5)*I0,-18,18);
 if(rhythmic&&faith<.92&&!e.focus&&!e.phraseEnd&&e.d<=.75){const old=e.d,gate=p.rhythm==='oneDrop'&&/keys|pulse/.test(r.name)?.55:p.rhythm==='gallop'?.82:p.rhythm==='floating'?1.15:.85+.2*pr;e.d=C(old*gate,.06,Math.min(old*1.15,bbB-e.B));if(e.d!==old)report.gateChanges++}
 if(p.rhythm==='drop'||p.rhythm==='swell')e.v=C(e.v*(.94+.10*tension),.025,1);
 if(p.rhythm==='funk'&&rhythmic&&!bass&&bins.has(n)&&!strong(e.B))e.v*=.84;
 if(p.rhythm==='sparse'&&!bass&&e.d<.2)e.v*=.8;
 if(p.rhythm==='half'&&bass)e.v=C(e.v*(.92+.14*Math.sin(e.B*Math.PI*pick([.5,1,2],R))),.025,1);
 report.dynamicEvents++}}
 // Use only already available kit hit names; never introduce a new bank or fallback.
 for(const d of dr){if(d.B<0||d.B>=bbB-.5)continue;const n=Math.round(d.B*4),g=group[d.n],pr=pattern(p,n,kick.has(n)?1:0,0,I,Math.floor(d.B/4));if(g==='fx')continue;const beat=strong(d.B);d.v=C(d.v*(.83+.19*pr+(beat?.06:0)),.025,1);if(g==='snare'&&!beat&&['funk','break','dnb'].includes(p.rhythm))d.v=C(d.v*.75,.025,1);report.drumEvents++}
}
function apply(P,ev,dr,opts){const {o,S,bbB,INS}=opts;if(!Number.isFinite(bbB)||bbB<=0)return;const ctx=context(o,S),R=rng(hash(o.seed,'math events')),report={version:1,genres:{melody:ctx.mel.id,harmony:ctx.harm.id,rhythm:ctx.groove.id},blend:ctx.blend,emotion:ctx.I,motifs:{},transforms:{},pitchChanges:0,gateChanges:0,dynamicEvents:0,drumEvents:0};P.math=report;
if(o.mineOnly)return;
const by=new Map();for(const e of ev){if(e.r.fx||e.uni||e.sym||e.lad||!Number.isFinite(e.m)||!Number.isFinite(e.B)||!Number.isFinite(e.d))continue;const a=by.get(e.r)||[];a.push(e);by.set(e.r,a)}
for(const [r,a] of by){a.sort((x,y)=>x.B-y.B||x.m-y.m);if(/^(lead|riff|counter|color|bass|sub)$/.test(r.name))planLine(a,/bass|sub/.test(r.name)?ctx.groove:ctx.mel,ctx,opts,R,ev,report)}
rhythmize(ev,dr,ctx,opts,R,report);
}
function measure(c){const d=c.meta?.detail||{},p=d.expression?.math,notes=(c.notes||[]).filter(n=>!n.skip&&!n.uni&&!n.sym&&!n.r.fx),main=notes.filter(n=>/^(lead|riff)$/.test(n.r.name)).sort((a,b)=>a.B-b.B),line=main.slice(0,128).map(n=>n.m),iv=intervals(line),rh=main.slice(1,128).map((n,i)=>Math.round((n.B-main[i].B)*4)),chunks=[];for(let i=0;i+4<=line.length;i+=4)chunks.push(line.slice(i,i+4));const rec=chunks.length>1?avg(chunks.slice(1).map(x=>Math.max(...chunks.slice(0,1).map(y=>sim(x,y))))):.5,ent=entropy(iv),hook=C(.35*rec+.25*(1-Math.abs(ent-.65))+.20*avg(iv.map(i=>Math.abs(i)<=5?1:0))+.20*(line.length>=4?1:0));return{hook,entropy:ent,rhythmEntropy:entropy(rh),recurrence:rec,model:p?.genres||null}}
function score(c,artistry){const m=measure(c);return{...m,score:C(.85*artistry+.15*100*m.hook,0,100)}}
function peak(buffer){let p=0;for(let i=0;i<buffer.numberOfChannels;i++){const a=buffer.getChannelData(i);for(const x of a){if(!Number.isFinite(x))throw Error('Non-finite rendered audio');p=Math.max(p,Math.abs(x))}}const limit=10**(-1/20),gain=p>limit?limit/p:1;if(gain<1)for(let i=0;i<buffer.numberOfChannels;i++){const a=buffer.getChannelData(i);for(let j=0;j<a.length;j++)a[j]*=gain}return{peakBefore:p,gain,ceilingDb:-1}}
root.PBCMath={version:1,IDS,PROFILES,SCALES,install,normalizeBlend,context,apply,score,peak,math:{rng,hash,weighted,soft,normal,poisson,exponential,dirichlet,entropy,edit,sim,euclid,transform,arc,pattern}};
})(typeof window==='object'?window:globalThis);
