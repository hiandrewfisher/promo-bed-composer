import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# Musicianship report on every bed (musicianship.js). Computed once the render
# has its final notes and its rendered trace, so it judges what was actually
# played and mixed: the element vocabulary (hook, earworm, riff, motif,
# ostinato, lick, leitmotif, groove, pocket, pulse, syncopation, breakbeat,
# polyrhythm, drop, bassline, sub-bass, walkdown, vamp, loop, stab, arpeggio,
# swell, texture), melody, harmony, rhythm, form, arrangement, the rendered
# mix against its targets, and prioritised fixes. A failure is recorded in the
# report instead of stopping the render.
a='<script src="sample-performance.js?v=5"></script>'
need(a,'module tag')
s=s.replace(a,a+'<script src="musicianship.js?v=1"></script>')

b='if(c.meta.detail)c.meta.detail.instrumentTrace=instrumentTrace;'
need(b,'trace stored')
s=s.replace(b,b+"if(c.meta.detail&&window.PBCMusicianship){try{c.meta.detail.musicianship=window.PBCMusicianship.report(c,"
  "{L:o.L,voiceLen:o.A?.len,trace:instrumentTrace,chan:c.meta.chan,mix:c.meta.mix||c.meta.detail.mixBalance,master:c.meta.detail.master})}"
  "catch(e){c.meta.detail.musicianship={error:String(e&&e.message||e)}}}")

# The export carries the report as its own field (not buried in composerChoices)
# and an overview across every rated bed.
c="composerChoices:t.detail?Object.fromEntries(Object.entries(t.detail).filter(([k])=>k!=='instrumentTrace')):null,"
need(c,'composerChoices')
s=s.replace(c,"musicianship:t.detail?.musicianship||null,composerChoices:t.detail?Object.fromEntries(Object.entries(t.detail).filter(([k])=>k!=='instrumentTrace'&&k!=='musicianship')):null,")
d="return{app:'Promo Bed Composer',exportSchema:3,renderBuild:window.PBC_VERSION,"
need(d,'export head')
s=s.replace(d,"return{app:'Promo Bed Composer',exportSchema:4,renderBuild:window.PBC_VERSION,musicianshipOverview:(()=>{try{return window.PBCMusicianship?.overview(beds)||null}catch(e){return{error:String(e&&e.message||e)}}})(),")

v='window.PBC_VERSION="v200";'
need(v,'version')
s=s.replace(v,'window.PBC_VERSION="v201";')
io.open(p,'w',encoding='utf-8').write(s);print('patch79 ok')
