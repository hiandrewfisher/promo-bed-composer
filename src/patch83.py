import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# The SFZ engine (sfz.js) reads each bank's own published .sfz: which recording covers which
# key, the velocity layers and how they crossfade, the round-robin takes, per-region tune,
# level, pan, release, and the groups that choke a ringing string. General MIDI is gone from
# the catalog (quality.js), so nothing is served by a one-sample-per-three-semitones preset.
a='<script src="musicianship.js?v=1"></script>'
need(a,'module tags')
s=s.replace(a,'<script src="sfz.js?v=1"></script>'+a)

# The trace no longer has a General MIDI case to label, and SFZ-served notes say so.
b=("sourceType:(n.actualBank||n.bk).startsWith('sy/')?'recorded hardware synth':(n.actualBank||n.bk).startsWith('ext/gm_')?'General MIDI':r.fx?'recorded effect':'instrument sample'")
need(b,'note trace label')
s=s.replace(b,"sourceType:(n.actualBank||n.bk).startsWith('sy/')?'recorded hardware synth':n.sfz?'SFZ multisample program':r.fx?'recorded effect':'instrument sample'")
c="sourceType:k.startsWith('sy/')?'recorded hardware synth':k.startsWith('ext/gm_')?'General MIDI':'instrument sample'"
need(c,'bank trace label')
s=s.replace(c,"sourceType:k.startsWith('sy/')?'recorded hardware synth':k.startsWith('deep/')?'SFZ multisample program':'instrument sample'")
d="gmNotes:instrumentTrace.events.filter(e=>e.bank?.startsWith('ext/gm_')).length,"
need(d,'gmNotes total')
s=s.replace(d,"gmNotes:0,sfzNotes:instrumentTrace.events.filter(e=>e.sfz).length,")

# realAuto no longer needs to exclude General MIDI ids: there are none.
e="function realAuto(x){return !!INS[x]&&!/^gm_/.test(x)&&x!=='vc_kalimba5'"
need(e,'realAuto')
s=s.replace(e,"function realAuto(x){return !!INS[x]&&x!=='vc_kalimba5'")

v='window.PBC_VERSION="v204";'
need(v,'version')
s=s.replace(v,'window.PBC_VERSION="v205";')
io.open(p,'w',encoding='utf-8').write(s);print('patch83 ok')
