import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def need(a,l,n=1):
    if s.count(a)!=n: print('ANCHOR %s x%d (want %d)'%(l,s.count(a),n));sys.exit(1)

# Music length applies to every WAV/MP3 mix. A music-library track copied
# s.duration once, when it was added (newBed's bedLength, and the
# "Original recording · 25s mix" label), and the length buttons only changed
# s.duration, so existing mixes kept their old length -- as did any mix nudged
# with Bed +5s / -5s. Now choosing a length sets it on every direct track:
# label updated, voice offset pulled in if the read no longer fits, and a mix
# that is playing restarts at the same point at its new length. New tracks
# already take s.duration. Composed beds are untouched; they recompose on their
# own when the length changes.
a=("s.duration=+b.dataset.duration;s.endFade=Math.min(s.endFade,s.duration);paintEndFade();"
   "for(const x of $('durations').querySelectorAll('button'))x.classList.toggle('selected',x===b);"
   "if(s.voice){updateSelection();render()}};")
need(a,'durations handler')
s=s.replace(a,
   "s.duration=+b.dataset.duration;s.endFade=Math.min(s.endFade,s.duration);paintEndFade();"
   "for(const x of $('durations').querySelectorAll('button'))x.classList.toggle('selected',x===b);"
   "{const L=s.duration,vl=s.voice?voiceOutputLength():0;let changed=0;"
   "for(const t of s.tracks){if(!t.direct)continue;if(t.bedLength!==L){t.bedLength=L;changed++}"
   "t.offset=clamp(t.offset||0,0,Math.max(0,L-vl));t.metaLine='Original recording · '+L+'s mix'}"
   "const cur=s.tracks[s.active];if(changed&&cur&&cur.direct&&typeof live!=='undefined'&&live){"
   "const f=clamp(livePosition()/Math.max(.001,live.length),0,1);play(s.active,f)}"
   "if(changed)setStatus(changed+' mix'+(changed>1?'es':'')+' set to '+L+'s')}"
   "if(s.voice){updateSelection();render()}};")
io.open(p,'w',encoding='utf-8').write(s);print('patch78 ok')
