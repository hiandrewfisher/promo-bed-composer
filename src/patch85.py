import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)
# credit the published SFZ programs the sample maps are now read from
a="Music theory: Tonal (MIT) in the browser, music21 (BSD) for score analysis."
need(a,'credits tail')
s=s.replace(a,"Sample maps: each bank's own published SFZ program, read at render time (Meta Open Sound, Karoryfer Growlybass); General MIDI playback has been removed. "+a)
io.open(p,'w',encoding='utf-8').write(s);print('patch85 ok')
