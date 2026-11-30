import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
a="\n  // The tune sings where a voice would."
if s.count(a)!=1: print('ANCHOR tuneGuard x%d'%s.count(a));sys.exit(1)
ins = """
  // Every bed has a melody, and the app now knows which line it is. Only beds built from an
  // arrangement plan tagged their tune (mel=1); the rest put a line on the lead and never
  // marked it, so the melody machinery -- the register guard, the phrasing, and above all the
  // harmony -- skipped them entirely. That is also why a bed could sound as though it had no
  // tune at all: nothing in the app treated one as such. The lead's own line is the melody;
  // failing a lead, the highest line among the riff and counter parts is.
  if(!ev.some(e=>e.mel===1)){const pick=nm=>{const r=roles[nm];if(!r)return null;const a=ev.filter(e=>e.r===r&&e.m!=null&&!e.uni&&!e.sym);return a.length>=6?a:null};
   let line=pick('lead')||pick('lead2');
   if(!line){let bs=-1;for(const nm of ['riff','counter']){const a=pick(nm);if(!a)continue;const mean=a.reduce((t,e)=>t+e.m,0)/a.length;if(mean>bs){bs=mean;line=a}}}
   if(line){for(const e of line)e.mel=1;meta.melodyTagged={notes:line.length,role:line[0].r.name}}}
"""
s=s.replace(a,ins+a)
io.open(p,'w',encoding='utf-8').write(s);print('patch102 ok')
