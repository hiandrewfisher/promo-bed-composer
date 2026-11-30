import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def rep(old,new,label):
    global s
    if s.count(old)!=1: print('ANCHOR %s x%d'%(label,s.count(old)));sys.exit(1)
    s=s.replace(old,new)
# Gating these by name missed the rest of the family -- a zither and a bowed psaltery walked
# in where the banjo was turned away. The test is the family now, and the permission is the
# genre's own family pool: a genre that lists organ, harpsichord, folk pluck, thumb piano or
# steel drum among its families can cast one, and a genre that does not cannot reach for one
# through a sibling or a library fallback.
rep("const CIRCUSINS=new Set('pipeorgan renorgan renorgfull renorg4 organ_loud organ_ped harpsi hpsi_it hpsi_fr hpsi_eng hpsi_flfull ganjo strumstick psaltery kalimba kalimba_t vc_kalimba5 mbira_b mbira_g steeldrum'.split(' '));",
    "const CIRCUSFAM=new Set(['organ','harpsi','folkpluck','kalimba','steeldrum']);",'circus set')
rep("&&(!CIRCUSINS.has(x)||GENREINS.has(x))",
    "&&(!CIRCUSFAM.has(FAMOF(x))||GENREINS.has(x)||!GFIT||GFIT.includes(FAMOF(x)))",'realAuto gate')
io.open(p,'w',encoding='utf-8').write(s);print('patch105 ok')
