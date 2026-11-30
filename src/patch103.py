import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def rep(old,new,label):
    global s
    if s.count(old)!=1: print('ANCHOR %s x%d'%(label,s.count(old)));sys.exit(1)
    s=s.replace(old,new)

# Instruments whose association is loud enough to colour a whole bed: a fairground or church
# organ, a harpsichord, a banjo, a thumb piano, a steel drum. Automatic casting may no longer
# reach for them. A genre that names one in its own bands still gets it -- baroque keeps its
# harpsichord, the world genres keep their kalimba -- but a pop or indie bed cannot wander
# into a carnival organ because nothing else was left in the pool.
a="let GENREINS=new Set();"
rep(a, a + " const CIRCUSINS=new Set('pipeorgan renorgan renorgfull renorg4 organ_loud organ_ped harpsi hpsi_it hpsi_fr hpsi_eng hpsi_flfull ganjo strumstick psaltery kalimba kalimba_t vc_kalimba5 mbira_b mbira_g steeldrum'.split(' '));",'genreins')
b="&&(REAL_ELECTRONIC||GENREINS.has(x)||INS[x][2]!=='sy'&&!['synbass','sub','synpad','synlead','synth'].includes(FAMOF(x)))}"
rep(b, "&&(!CIRCUSINS.has(x)||GENREINS.has(x))"+b,'realAuto')
io.open(p,'w',encoding='utf-8').write(s);print('patch103 ok')
