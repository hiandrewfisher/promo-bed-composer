import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# The melody is not pushed into the distance. A lead on a reed, pipe, bowed
# string, organ or mallet used to get a 45% bigger reverb send and a longer
# pre-delay, so a line that was too high was made to sound far away instead of
# being written lower. patch75 now places the line in the instrument's singing
# range, so the distance treatment stays only on the counter and doubling parts
# it was meant to sit behind the tune.
a="const far=/^(lead|counter|dbl)/.test(name||'')&&SHRILL.test((st.kind||''));"
need(a,'far')
s=s.replace(a,"const far=/^(counter|dbl)/.test(name||'')&&SHRILL.test((st.kind||''));")

# v200: every bed has a tune again (patch74), the melody is written in range
# with the accompaniment under it (patch75), every melody gets its harmony
# (patch76), and the lead is no longer sent to the back (this patch).
b='window.PBC_VERSION="v199";'
need(b,'version')
s=s.replace(b,'window.PBC_VERSION="v200";')
io.open(p,'w',encoding='utf-8').write(s);print('patch77 ok')
