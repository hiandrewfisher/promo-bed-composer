import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def rep(old,new,label):
    global s
    if s.count(old)!=1: print('ANCHOR %s x%d'%(label,s.count(old)));sys.exit(1)
    s=s.replace(old,new)

# Three layers had to agree before an instrument could be cast, and two of them still named
# only acoustic families for these genres. GFAM is the pool of families a genre may draw on
# and SIG is the family its signature role must use: modern pop could not reach synkeys or
# synth at all, and indie could reach neither those nor a synth pad, so the keys part fell to
# whatever acoustic instrument was left. Kalimba, harp and flute leave the modern pop pools;
# they are what made a pop bed sound like a music box.
rep("drivepop:[...ACOUSTIC_POP,'epiano','organ','mallet','strings','kalimba','synbass','synpad','brass','sax']",
    "drivepop:[...ACOUSTIC_POP,'epiano','synkeys','synth','synbass','synpad','organ','mallet','strings','brass','sax']",'GFAM drivepop')
rep("indie:[...ACOUSTIC_POP,'epiano','mallet','kalimba','strings','upright','vibes','harp','organ','brass','flute']",
    "indie:[...ACOUSTIC_POP,'epiano','synkeys','synpad','synth','synbass','mallet','strings','upright','vibes','organ']",'GFAM indie')
rep("funk:['epiano','piano','organ','eguitar','ebass','vibes','synbass','sax','brass']",
    "funk:['epiano','synkeys','synth','piano','organ','eguitar','ebass','vibes','synbass','sax','brass']",'GFAM funk')

# The signature role is the one that tells you the genre. An electric piano is what says
# "modern pop" the way a glockenspiel never will.
rep("drivepop:{keys:['piano','eguitar','acguitar','synth','synkeys']}",
    "drivepop:{keys:['epiano','synkeys','synth','piano','eguitar','acguitar']}",'SIG drivepop')
rep("indie:{keys:['piano','epiano','acguitar','eguitar']}",
    "indie:{keys:['epiano','piano','synkeys','synpad','acguitar','eguitar']}",'SIG indie')
rep("funk:{keys:['epiano','eguitar','synkeys'],riff:['eguitar','epiano'],bass:['ebass','synbass']}",
    "funk:{keys:['epiano','eguitar','synkeys'],riff:['eguitar','epiano','synth'],bass:['ebass','synbass']}",'SIG funk')
io.open(p,'w',encoding='utf-8').write(s);print('patch97 ok')
