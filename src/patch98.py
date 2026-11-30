import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def rep(old,new,label):
    global s
    if s.count(old)!=1: print('ANCHOR %s x%d'%(label,s.count(old)));sys.exit(1)
    s=s.replace(old,new)
# The only organs in the bank are a full pipe organ and a Renaissance organ, and the mallet
# family is glockenspiel, xylophone, marimba, tubular bells and chimes. Neither belongs in
# modern pop or indie: between them they were cast 34 times in 40 beds, and they are most of
# what made these beds sound like a children's television theme. Vibraphone is its own family
# and stays. Funk keeps its horns; pop and indie lose theirs.
rep("drivepop:[...ACOUSTIC_POP,'epiano','synkeys','synth','synbass','synpad','organ','mallet','strings','brass','sax']",
    "drivepop:[...ACOUSTIC_POP,'epiano','synkeys','synth','synbass','synpad','strings','vibes','sax']",'GFAM drivepop 2')
rep("indie:[...ACOUSTIC_POP,'epiano','synkeys','synpad','synth','synbass','mallet','strings','upright','vibes','organ']",
    "indie:[...ACOUSTIC_POP,'epiano','synkeys','synpad','synth','synbass','strings','upright','vibes']",'GFAM indie 2')
rep("funk:['epiano','synkeys','synth','piano','organ','eguitar','ebass','vibes','synbass','sax','brass']",
    "funk:['epiano','synkeys','synth','piano','eguitar','ebass','vibes','synbass','sax','brass']",'GFAM funk 2')
io.open(p,'w',encoding='utf-8').write(s);print('patch98 ok')
