import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def rep(old,new,label):
    if s.count(old)!=1: print('ANCHOR %s x%d'%(label,s.count(old)));sys.exit(1)
    return s.replace(old,new)

# A genre may cast the instruments it names. Automatic casting excluded every synthesized
# instrument and every synth family unless REAL_ELECTRONIC was on, and that flag only came on
# when at least 65% of the blend was EDM, house, techno, drum & bass, dubstep or new wave.
# Upbeat Pop, Funk and Indie Pop are not on that list, so a bed in those genres could not
# contain a synthesizer at all -- and since the only recorded bank left after General MIDI
# went is VCSL, an acoustic and folk library, acoustic was the whole palette. A modern record
# is mostly electric piano, analog pads, plucked synths and synth bass, which is why every
# bed sounded old-timey. A synth a genre names in its own bands is now castable in that
# genre; a genre that names none still stays acoustic.
a="let GPOOL=null,AVOID={},GN='',WHY={},KEEP={},FAV=null,REAL_ELECTRONIC=false;"
s=rep(a,a+" let GENREINS=new Set();",'genreins decl')

b="&&(REAL_ELECTRONIC||INS[x][2]!=='sy'&&!['synbass','sub','synpad','synlead','synth'].includes(FAMOF(x)))}"
s=rep(b,"&&(REAL_ELECTRONIC||GENREINS.has(x)||INS[x][2]!=='sy'&&!['synbass','sub','synpad','synlead','synth'].includes(FAMOF(x)))}",'realAuto gate')

# The acoustic last-resort pool named four instruments the bank does not have (steinway,
# wurli, cp80, violin), so a slot could collapse to a single survivor: one keys instrument was
# cast in 38% of forty consecutive beds because nothing else was left to choose.
c="const pool=rn==='bass'?['jazzbass','dbpizz2','bassvi','sneaky']"
if s.count(c)!=1: print('fallback bass pool x%d'%s.count(c));sys.exit(1)
s=s.replace(c,"const pool=rn==='bass'?['jazzbass','swagbass','bassvi','sneaky']")
d="rn==='lead'||rn==='riff'||rn==='counter'?['grand','steinway','kawai','nylon','shiny_ac','eguitar','wurli','cp80','flute','cello','violin']:['grand','steinway','kawai','nylon','shiny_ac','eguitar','wurli','cp80','harp','vibes']"
s=rep(d,"rn==='lead'||rn==='riff'||rn==='counter'?['grand','kawai','nylon','shiny_ac','eguitar','pianet','flute','cello']:['grand','kawai','nylon','shiny_ac','eguitar','pianet','harp','vibes']",'fallback pools')
io.open(p,'w',encoding='utf-8').write(s);print('patch95 ok')
