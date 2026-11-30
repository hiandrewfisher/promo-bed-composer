import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# Surrogate round robin. The banks hold one recording per pitch, so a repeated
# note returned the identical waveform; the only per-note humanization was
# HSH(n.B,n.m), a hash of bar and pitch, which by construction cannot tell two
# notes of the same pitch in one bar apart. Measured over the 20-bed export of
# 2026-11-30: 93% of notes replayed a waveform already heard at that pitch, and
# 16 repeats of one nylon-guitar pitch drew 4 distinct pitch offsets spanning
# 0.43 cents. PBCSamplePerformance.variation() keys off the note's own onset, so
# every note differs in pitch, brightness and transient length while staying
# deterministic in (seed, bank, pitch, role, onset): audition and export match.

a1='<script src="sample-performance.js?v=4"></script>'
need(a1,'module version')
s=s.replace(a1,'<script src="sample-performance.js?v=5"></script>')

a2=("  const rate=2**((n.m-n.key)/12+(n.tune+TUNE+(r.drift||0)+(n.det||0)"
    "+H.g()*(r.fx?0:tuned?1.3:.35))/1200);")
need(a2,'rate')
s=s.replace(a2,
  "  const ORG0=!r.fx&&INS[r.id]?.[2]!=='sy',"
  "PERCK=/^(pluck|synthpluck|glock|xylo|marimba|vibes|harp|pizz|mallet|stac)/.test(k||''),"
  "VR=ORG0?window.PBCSamplePerformance.variation("
  "o.seed,n.actualBank||n.bk||'',n.m||0,r.name||'',n.t??0,PERCK):null;\n"
  "  const rate=2**((n.m-n.key)/12+(n.tune+TUNE+(r.drift||0)+(n.det||0)+(VR?VR.cents:0)"
  "+H.g()*(r.fx?0:tuned?1.3:.35))/1200);")

# strike and embouchure move between takes, so the recorded top end moves too
a3='if(spPlan)lpF=Math.max(lpF,spPlan.sustained?14500:19500);'
need(a3,'lpF')
s=s.replace(a3,a3+'if(VR)lpF=clamp(lpF*VR.bright,300,20000);')

# contact time is never twice the same; the envelope attack carries that
a4='const naturalAtt=(n.leg2?1.7:1)*(sus?(v<.45?1.6:v>.72?.6:1):1)*f.att'
need(a4,'attack')
s=s.replace(a4,'const naturalAtt=(VR?VR.attack:1)*(n.leg2?1.7:1)*(sus?(v<.45?1.6:v>.72?.6:1):1)*f.att')

# start a little way into the recording's leading silence, never into its
# transient: the attack itself stays whole
a5=("s.start(start,naturalOffset||(['ens','pad','synpad','saw'].includes(k)?R()*.03"
    ":organic?0:R()*.002));")
need(a5,'start')
s=s.replace(a5,
  "const vrOff=VR&&!naturalOffset&&spPlan?Math.min(.0045,Math.max(0,spPlan.a.first))*VR.startJitter:0;"
  "if(full&&vrOff)trace.variationOffset=vrOff;"
  "s.start(start,naturalOffset||vrOff||(['ens','pad','synpad','saw'].includes(k)?R()*.03"
  ":organic?0:R()*.002));")

a6='tuningCents:n.tune+TUNE+(r.drift||0)+(n.det||0),'
need(a6,'trace')
s=s.replace(a6,'tuningCents:n.tune+TUNE+(r.drift||0)+(n.det||0)+(VR?VR.cents:0),variation:VR,')

io.open(p,'w',encoding='utf-8').write(s);print('patch72 ok')
