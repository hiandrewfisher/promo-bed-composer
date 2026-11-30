/* SFZ multisample engine: the sample maps read from the instrument's own .sfz file.

   The banks are published as SFZ — Meta Open Sound, Karoryfer Growlybass, bigcat cello,
   Salamander, Virtuosity Drums — and the .sfz is where the instrument's real structure
   lives: which recording covers which key, the velocity layers and how they crossfade,
   the round-robin takes, per-region tuning, level, pan, release and the groups that choke
   a ringing string. Transcribing one URL per pitch throws all of that away.

     PBCSfz.parse(text, {basePath})  -> program {regions, control, keyswitches, ...}
     PBCSfz.match(program, opts)     -> every region that sounds, each with its gain
     PBCSfz.pick(program, opts)      -> the one loudest region (single-sample playback)
     PBCSfz.variants(program)        -> the distinct (velocity layer x take) sets, for prefetch
     PBCSfz.summary(program)         -> what the file holds: keys, layers, takes, groups

   Opcode support covers every opcode these banks use, plus the standard round-robin and
   envelope opcodes: region/group/global/master/control headers with inheritance,
   default_path, sample, key, lokey, hikey, pitch_keycenter, lovel, hivel, lorand, hirand,
   seq_length, seq_position, lochan, hichan, sw_last, sw_lokey, sw_hikey, sw_default,
   group, off_by, off_mode, trigger, volume, pan, tune, transpose, pitch_random, amp_random,
   amp_veltrack, amp_velcurve_N, xfin_lovel, xfin_hivel, xfout_lovel, xfout_hivel,
   xf_velcurve, rt_decay, offset, end, count, loop_mode, loop_start, loop_end and ampeg_*.
   Unknown opcodes are kept verbatim on the region rather than dropped. */
(function(root){
'use strict';
const VERSION=1;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),num=x=>{const v=parseFloat(x);return Number.isFinite(v)?v:null};
const NOTE={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
// A key can be a number or a note name: c4, F#3, Bb-1. Middle C = C4 = 60 (SFZ default).
function key(v){
 if(v==null)return null;
 const s=String(v).trim();if(/^-?\d+$/.test(s))return +s;
 const m=/^([a-gA-G])([#b]*)(-?\d+)$/.exec(s);if(!m)return null;
 let alt=0;for(const c of m[2])alt+=c==='#'?1:-1;
 return (+m[3]+1)*12+NOTE[m[1].toLowerCase()]+alt;
}
const INT=new Set(['lokey','hikey','pitch_keycenter','lovel','hivel','seq_length','seq_position','lochan','hichan','group','off_by','offset','end','count','loop_start','loop_end','sw_last','sw_lokey','sw_hikey','sw_default','transpose','bend_up','bend_down']);
const FLOAT=new Set(['lorand','hirand','volume','pan','tune','pitch_random','amp_random','amp_veltrack','rt_decay','xfin_lovel','xfin_hivel','xfout_lovel','xfout_hivel','xf_velcurve','ampeg_attack','ampeg_decay','ampeg_sustain','ampeg_release','ampeg_hold','ampeg_delay','width','position','delay']);
const KEYOP=new Set(['lokey','hikey','pitch_keycenter','sw_last','sw_lokey','sw_hikey','sw_default']);

function parse(text,opts={}){
 let src=String(text==null?'':text);
 const control={default_path:'',basePath:opts.basePath||''};
 // ARIA extensions: #define macros are substituted; #include pulls in other files, which a
 // single-file parse cannot resolve, so the names are reported and the program is marked partial.
 const defines={},includes=[];
 src=src.replace(/^[ \t]*#define[ \t]+(\$\w+)[ \t]+(\S+)[ \t]*$/gm,(m,k,v)=>{defines[k]=v;return ''});
 src=src.replace(/^[ \t]*#include[ \t]+"([^"]+)"[ \t]*$/gm,(m,f)=>{includes.push(f);return ''});
 if(Object.keys(defines).length){const re=new RegExp(Object.keys(defines).map(k=>k.replace(/\$/,'\\$')).join('|'),'g');src=src.replace(re,m=>defines[m])}
 // Strip comments, keep sample= values intact (a path may contain // only inside a comment
 // at line level, which is how these files are written).
 const lines=src.split(/\r?\n/).map(l=>{const i=l.indexOf('//');return i>=0?l.slice(0,i):l});
 // Tokenise into <header> markers and opcode=value pairs. A value runs to the next
 // opcode= or header, so sample names may contain spaces (they do in the cello programs).
 const toks=[];
 for(const line of lines){
  const re=/<(\w+)>|([a-zA-Z_][\w.]*)=([^=<]*)(?=(?:\s[a-zA-Z_][\w.]*=)|\s*<|\s*$)/g;let m;
  while((m=re.exec(line))){
   if(m[1])toks.push({h:m[1].toLowerCase()});
   else toks.push({k:m[2].toLowerCase(),v:m[3].trim()});
  }
 }
 const cast=(k,v)=>{
  if(KEYOP.has(k)){const n=key(v);return n==null?null:n}
  if(INT.has(k)){const n=num(v);return n==null?null:Math.round(n)}
  if(FLOAT.has(k))return num(v);
  if(/^amp_velcurve_\d+$/.test(k))return num(v);
  return v;
 };
 let cur=null,scope={global:{},master:{},group:{}},regions=[];
 const put=(target,k,v)=>{const c=cast(k,v);if(c!==null&&c!==undefined)target[k]=c};
 for(const t of toks){
  if(t.h){
   const h=t.h;
   if(h==='control'){cur='control';continue}
   if(h==='global'){scope.global={};scope.master={};scope.group={};cur='global';continue}
   if(h==='master'){scope.master={};scope.group={};cur='master';continue}
   if(h==='group'){scope.group={};cur='group';continue}
   if(h==='region'){regions.push({...scope.global,...scope.master,...scope.group});cur='region';continue}
   cur=h;continue; // <curve>, <effect>: recorded but not applied
  }
  if(!t.k)continue;
  if(cur==='control'){if(t.k==='default_path')control.default_path=t.v.replace(/\\/g,'/');else put(control,t.k,t.v);continue}
  if(cur==='global'){put(scope.global,t.k,t.v);continue}
  if(cur==='master'){put(scope.master,t.k,t.v);continue}
  if(cur==='group'){put(scope.group,t.k,t.v);continue}
  if(cur==='region'&&regions.length){put(regions[regions.length-1],t.k,t.v);continue}
 }
 // Normalise: key= sets the range and the centre; resolve sample paths; default ranges.
 const base=(control.basePath||'').replace(/\/+$/,''),dp=control.default_path||'';
 const out=[];
 for(const r of regions){
  if(!r.sample)continue;
  const k=r.key!=null?key(r.key):null;
  if(k!=null){if(r.lokey==null)r.lokey=k;if(r.hikey==null)r.hikey=k;if(r.pitch_keycenter==null)r.pitch_keycenter=k}
  if(r.lokey==null)r.lokey=0;if(r.hikey==null)r.hikey=127;
  if(r.pitch_keycenter==null)r.pitch_keycenter=60;
  if(r.lovel==null)r.lovel=1;if(r.hivel==null)r.hivel=127;
  if(r.lorand==null)r.lorand=0;if(r.hirand==null)r.hirand=1;
  const rel=String(r.sample).replace(/\\/g,'/').replace(/^\/+/,'');
  r.samplePath=(dp?dp.replace(/\/+$/,'')+'/':'')+rel;
  r.url=base?base+'/'+r.samplePath:r.samplePath;
  out.push(r);
 }
 const sw=[...new Set(out.map(r=>r.sw_last).filter(x=>x!=null))].sort((a,b)=>a-b);
 return{version:VERSION,control,regions:out,keyswitches:sw,defines,includes,partial:includes.length>0&&!out.length,
  swDefault:out.find(r=>r.sw_default!=null)?.sw_default??(sw.length?sw[0]:null),
  hasRoundRobin:out.some(r=>r.lorand>0||r.hirand<1||r.seq_length>1),
  hasVelocityLayers:new Set(out.map(r=>r.lovel+'-'+r.hivel)).size>1};
}

/* ---- gain ---- */
// velcurve: default (vel/127)^2, or the amp_velcurve_N points when the file gives them.
function velcurve(r,vel){
 const pts=[];for(const k in r)if(/^amp_velcurve_\d+$/.test(k)){const n=+k.slice(14);if(n>=0&&n<=127)pts.push([n,r[k]])}
 if(!pts.length){const x=clamp(vel,0,127)/127;return x*x}
 pts.sort((a,b)=>a[0]-b[0]);
 if(!pts.some(p=>p[0]<=1))pts.unshift([1,0]);
 if(!pts.some(p=>p[0]>=127))pts.push([127,1]);
 const v=clamp(vel,1,127);
 for(let i=1;i<pts.length;i++){const [x0,y0]=pts[i-1],[x1,y1]=pts[i];
  if(v<=x1){const t=x1===x0?0:(v-x0)/(x1-x0);return y0+(y1-y0)*t}}
 return pts[pts.length-1][1];
}
const xf=(t,power)=>{t=clamp(t,0,1);return power?Math.sqrt(t):t};
// Crossfade gain from xfin_* (fade up) and xfout_* (fade down) velocity windows.
function xfade(r,vel){
 const power=r.xf_velcurve===undefined?true:String(r.xf_velcurve)!=='gain';let g=1;
 if(r.xfin_lovel!=null&&r.xfin_hivel!=null&&r.xfin_hivel>r.xfin_lovel){
  if(vel<=r.xfin_lovel)g*=0;else if(vel<r.xfin_hivel)g*=xf((vel-r.xfin_lovel)/(r.xfin_hivel-r.xfin_lovel),power);
 }
 if(r.xfout_lovel!=null&&r.xfout_hivel!=null&&r.xfout_hivel>r.xfout_lovel){
  if(vel>=r.xfout_hivel)g*=0;else if(vel>r.xfout_lovel)g*=xf(1-(vel-r.xfout_lovel)/(r.xfout_hivel-r.xfout_lovel),power);
 }
 return g;
}
function gainOf(r,vel){
 const vt=r.amp_veltrack==null?100:r.amp_veltrack;
 const vc=velcurve(r,vel),amp=1-(vt/100)*(1-vc);
 return clamp(amp,0,4)*Math.pow(10,(r.volume||0)/20)*xfade(r,vel);
}

/* ---- selection ---- */
// Every region that sounds for this note, loudest first. SFZ layers can sound together:
// two crossfading velocity layers both play, which is how a real dynamic blend works.
function match(prog,opts={}){
 const pitch=opts.pitch==null?60:Math.round(opts.pitch),vel=clamp(opts.velocity==null?96:Math.round(opts.velocity),1,127);
 const chan=opts.chan==null?1:opts.chan,rnd=opts.random==null?0.5:clamp(opts.random,0,0.999999);
 const ks=opts.keyswitch===undefined?prog.swDefault:opts.keyswitch,seq=opts.seq==null?0:opts.seq;
 const trig=opts.trigger||'attack';
 const hit=[];
 for(const r of prog.regions||[]){
  if(pitch<r.lokey||pitch>r.hikey)continue;
  if(vel<r.lovel||vel>r.hivel)continue;
  if(r.lochan!=null&&chan<r.lochan)continue;
  if(r.hichan!=null&&chan>r.hichan)continue;
  if(r.sw_last!=null&&ks!=null&&r.sw_last!==ks)continue;
  if(!(rnd>=r.lorand&&(rnd<r.hirand||r.hirand>=1)))continue;
  if(r.seq_length>1){const pos=(seq%r.seq_length)+1;if((r.seq_position||1)!==pos)continue}
  const rt=r.trigger||'attack';
  if(rt!==trig&&!(trig==='attack'&&(rt==='first'||rt==='legato')))continue;
  const g=gainOf(r,vel);
  if(g<=0)continue;
  hit.push({region:r,gain:g,url:r.url,samplePath:r.samplePath,
   pitchKeyCenter:r.pitch_keycenter,transposeSemitones:pitch-r.pitch_keycenter,
   tuneCents:(r.tune||0)+100*(r.transpose||0),pan:r.pan||0,
   release:r.ampeg_release==null?null:r.ampeg_release,
   attack:r.ampeg_attack==null?null:r.ampeg_attack,
   offset:r.offset||0,end:r.end==null?null:r.end,
   loop:r.loop_mode&&r.loop_mode!=='no_loop'?{mode:r.loop_mode,start:r.loop_start??null,end:r.loop_end??null}:null,
   group:r.group==null?null:r.group,offBy:r.off_by==null?null:r.off_by,
   pitchRandomCents:r.pitch_random||0,ampRandomDb:r.amp_random||0});
 }
 hit.sort((a,b)=>b.gain-a.gain);
 return hit;
}
function pick(prog,opts={}){const m=match(prog,opts);return m.length?m[0]:null}

// The distinct sample sets in the file: one per (velocity window x take window x keyswitch),
// each with the pitch->url map for that set. This is what a per-pitch loader needs.
function variants(prog){
 const by=new Map();
 for(const r of prog.regions||[]){
  const k=[r.lovel,r.hivel,r.lorand,r.hirand,r.seq_position??0,r.sw_last??'',r.trigger||'attack',r.lochan??'',r.hichan??''].join('|');
  let e=by.get(k);
  if(!e){e={lovel:r.lovel,hivel:r.hivel,lorand:r.lorand,hirand:r.hirand,seqPosition:r.seq_position??null,
    keyswitch:r.sw_last??null,trigger:r.trigger||'attack',lochan:r.lochan??null,hichan:r.hichan??null,urls:{},keys:[]};by.set(k,e)}
  // the recording for a pitch is the one whose centre is nearest, as a sampler picks it
  for(let p=r.lokey;p<=r.hikey;p++){
   const prev=e.urls[p];
   if(!prev||Math.abs(p-r.pitch_keycenter)<Math.abs(p-e._c[p])){e.urls[p]=r.url;(e._c=e._c||{})[p]=r.pitch_keycenter}
  }
 }
 const out=[...by.values()].map(e=>{delete e._c;e.keys=Object.keys(e.urls).map(Number).sort((a,b)=>a-b);return e});
 out.sort((a,b)=>a.lovel-b.lovel||a.lorand-b.lorand||(a.seqPosition||0)-(b.seqPosition||0));
 return out;
}

function summary(prog){
 const rs=prog.regions||[],vel=[...new Set(rs.map(r=>r.lovel+'-'+r.hivel))].sort(),
  takes=[...new Set(rs.map(r=>r.lorand+'-'+r.hirand))].length,
  keys=rs.length?[Math.min(...rs.map(r=>r.lokey)),Math.max(...rs.map(r=>r.hikey))]:null,
  centres=[...new Set(rs.map(r=>r.pitch_keycenter))].sort((a,b)=>a-b);
 return{regions:rs.length,samples:new Set(rs.map(r=>r.samplePath)).size,
  keyRange:keys,recordedPitches:centres.length,velocityLayers:vel.length,velocityWindows:vel,
  takesPerLayer:takes,groups:[...new Set(rs.map(r=>r.group).filter(x=>x!=null))].length,
  keyswitches:prog.keyswitches.slice(),crossfaded:rs.some(r=>r.xfin_hivel!=null||r.xfout_hivel!=null),
  variants:variants(prog).length};
}
root.PBCSfz={version:VERSION,parse,match,pick,variants,summary,key,gainOf,velcurve,xfade};
})(typeof window==='object'?window:globalThis);
