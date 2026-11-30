import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def rep(old,new,label):
    global s
    if s.count(old)!=1: print('ANCHOR %s x%d'%(label,s.count(old)));sys.exit(1)
    s=s.replace(old,new)

# ---- group buses: parts that belong together move together ----
# Every strip fed one bus straight into the master, so the only thing holding the parts to
# each other was the master glue compressor hearing all of them at once. Real records bus the
# music, the kit and the low end separately, compress each group, and let those groups share a
# little saturation: when the snare hits, the whole kit ducks together instead of each drum
# ducking alone, and the harmony parts breathe as one instrument rather than eight.
a="const CB=C.createGain();CB.gain.value=1;CB.connect(M);"
rep(a, a + """const BUSD={music:{th:-20,ra:2.2,at:.012,re:.18,sat:.055},rhythm:{th:-15,ra:3.2,at:.004,re:.10,sat:.04},low:{th:-17,ra:2.6,at:.012,re:.12,sat:.07}};
 const BUSES={},busOf=nb=>/^(kick|snare|hat|cym|tom|perc|drums)$/.test(nb)?'rhythm':/^(bass|sub)$/.test(nb)?'low':/^(fx|mech|mine)$/.test(nb)?null:'music';
 const bus=g=>{if(!g)return CB;if(BUSES[g])return BUSES[g];const inp=C.createGain();if(!full){inp.connect(CB);return BUSES[g]=inp}
  const d=BUSD[g],cp=C.createDynamicsCompressor();cp.threshold.value=d.th;cp.ratio.value=d.ra;cp.attack.value=d.at;cp.release.value=d.re;cp.knee.value=12;
  const sum=C.createGain();inp.connect(cp);cp.connect(sum);
  const ws=C.createWaveShaper();ws.curve=crv(2.2);ws.oversample='2x';const sg=C.createGain();sg.gain.value=d.sat;cp.connect(ws).connect(sg).connect(sum);
  sum.connect(CB);return BUSES[g]=inp};""",'CB decl')

# every strip now lands on its group rather than straight on the master
for lbl in ['strip out','ott out']:
    if s.count("nd.connect(toward||CB);")>=1:
        s=s.replace("nd.connect(toward||CB);","nd.connect(toward||bus(busOf(nb)));",1)
s=s.replace(".connect(og).connect(toward||CB)",".connect(og).connect(toward||bus(busOf(nb)))")
if 'toward||CB' in s: print('WARN leftover toward||CB x%d'%s.count('toward||CB'))

# ---- every instrument gets a finished chain ----
# Thirteen of twenty-one strips had no compressor and most had no saturation, so a pad or a
# counter-line went to the master raw while the keys and the bass arrived shaped. Each family
# now has dynamics and a little analog colour of its own; anything the user set by hand still
# wins, because the hand settings are applied after these.
b="if(ux&&ux.comp!=null)st.comp=ux.comp>0?[-8-30*ux.comp,1.5+6*ux.comp,.01,.15]:null;"
rep(b, """if(full){const CMP={keys:[-20,2,.02,.2],pulse:[-18,2.2,.012,.16],riff:[-18,2.5,.01,.15],pad:[-24,1.8,.05,.35],pad2:[-24,1.8,.05,.35],lead:[-20,2.2,.015,.18],counter:[-20,2,.02,.2],color:[-22,2,.02,.2],dbl:[-22,2,.02,.2],bass:[-22,3.5,.01,.12],sub:[-20,3,.01,.15],kick:[-18,4,.008,.1],snare:[-20,3,.005,.12],hat:[-24,2.5,.004,.06],cym:[-26,2,.01,.2],tom:[-20,3,.006,.12],perc:[-22,2.8,.004,.09],fx:[-24,2,.02,.2]},
  SAT={keys:.05,pulse:.05,riff:.07,pad:.03,pad2:.03,lead:.06,counter:.05,color:.04,dbl:.04,bass:.12,sub:.05,kick:.06,snare:.07,tom:.05,perc:.04,hat:.02,cym:.02};
  if(st.comp==null&&CMP[nb])st.comp=CMP[nb];if(st.sat==null&&SAT[nb])st.sat=SAT[nb]}
 """+b,'comp defaults')
io.open(p,'w',encoding='utf-8').write(s);print('patch99 ok')
