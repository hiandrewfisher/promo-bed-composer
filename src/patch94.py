import io,sys,os
p=os.path.join(os.path.dirname(__file__),'..','index.html')
s=io.open(p,encoding='utf-8').read()
def rep(old,new,label):
    if s.count(old)!=1: print('ANCHOR %s x%d'%(label,s.count(old)));sys.exit(1)
    return s.replace(old,new)

# Modern genres were cast from an old-timey palette: glockenspiel and xylophone riffs,
# acoustic grand and upright keys, a string-ensemble pad, a recorder lead -- and not one
# synthesizer in any of the three genres the ratings actually use, while the bank holds 16
# synth pads, 19 synth basses, 8 synth plucks and 8 synth leads that were never cast.
# Several ids in these tables also name instruments the bank does not have (wurli, cp80,
# steinway, violin, recorder), so those slots collapsed to a single survivor: one keys
# instrument was cast in 38% of beds because it was the only candidate left standing.

old="""bands:[{keys:['grand','kawai'],pulse:['marimba','kalimba'],bass:['bassvi','swagbass'],riff:['glock','xylo'],lead:['eguitar','flute'],color:['glock']},
  {keys:['cp80','wurli'],pulse:['eguitar'],bass:['swagbass','jazzbass'],riff:['marimba'],lead:['saxello','violin']},
  {keys:['steinway'],pulse:['fmclav','kalimba'],bass:['bassvi'],riff:['vibeshard','glock'],lead:['eguitar']}]"""
new="""bands:[{keys:['pianet','jd_digi'],pulse:['j6_pwpl','jd_pluck'],bass:['mg1_moog','j6_pulse'],riff:['xp_phase','jd_bright'],lead:['eguitar','jp4_lead'],color:['a4_fm']},
  {keys:['fmpiano','pianet'],pulse:['eguitar','z1_plucky'],bass:['swagbass','xp_snappy'],riff:['z1_plucky','jd_pluck'],lead:['jd_orange','eguitar'],color:['j6_new']},
  {keys:['jp4_piano','grand'],pulse:['fmclav','xp_sawpl'],bass:['un_mgbass','jazzbass'],riff:['jd_pluck','a4_fm'],lead:['eguitar','xp_phase'],color:['jx_strings']}]"""
s=rep(old,new,'drivepop bands')
s=rep("d:'Punchy kick and claps, pumping bass, piano and plucked hooks'",
      "d:'Punchy kick and claps, analog bass, electric piano and plucked synth hooks'",'drivepop desc')

old="""bands:[{keys:['kawai','grand'],pulse:['eguitar'],riff:['glock','xylo'],bass:['jazzbass','swagbass'],pad:['strings'],color:['chimes']},
  {keys:['knight','kawai'],pulse:['eguitar','marimba'],riff:['vibeshard','glock'],bass:['swagbass'],lead:['trumpet','recorder']},
  {keys:['grand'],pulse:['steel'],riff:['eguitar','glock'],bass:['jazzbass'],pad:['strings'],lead:['violin']}]"""
new="""bands:[{keys:['pianet','kawai'],pulse:['eguitar'],riff:['j6_pwpl','a4_fm'],bass:['jazzbass','swagbass'],pad:['j6_open','jx_strings'],color:['esq_bell']},
  {keys:['grand','pianet'],pulse:['eguitar','z1_plucky'],riff:['eguitar','jd_pluck'],bass:['swagbass','mg1_moog'],pad:['un_lush','jp4_pwm'],lead:['eguitar']},
  {keys:['k3_ep','pianet'],pulse:['steel','eguitar'],riff:['xp_sawpl','vibes'],bass:['jazzbass','j6_short'],pad:['j6_new','k3_gentle'],lead:['jd_bright','eguitar']}]"""
s=rep(old,new,'indie bands')
s=rep("d:'Piano, chorused electric guitar, glockenspiel hooks'",
      "d:'Electric piano, chorused guitar, warm analog pads and plucked hooks'",'indie desc')

# Funk's clavinet, Wurlitzer and horns are the idiom, not a dated accident: the ids are
# corrected to instruments the bank has and a Moog-style bass joins the rotation.
old="""bands:[{keys:['wurli'],pulse:['eguitar'],bass:['jazzbass','swagbass'],lead:['tenorsax','saxello'],riff:['fmclav'],color:['trumpet']},
  {keys:['fmclav'],pulse:['eguitar'],bass:['jazzbass'],lead:['trumpet','tenorsax'],riff:['wurli'],color:['trombone','trumpet']},
  {keys:['grand','steinway'],pulse:['fmclav'],bass:['swagbass','jazzbass'],lead:['tenorsax','harmonica'],riff:['vibes'],color:['trumpet']}]"""
new="""bands:[{keys:['pianet','fmclav'],pulse:['eguitar'],bass:['jazzbass','swagbass'],lead:['tenorsax','saxello'],riff:['fmclav'],color:['trumpet']},
  {keys:['fmclav'],pulse:['eguitar'],bass:['jazzbass','mg1_moog'],lead:['trumpet','tenorsax'],riff:['pianet'],color:['trombone','trumpet']},
  {keys:['grand','pianet'],pulse:['fmclav'],bass:['swagbass','un_mgbass'],lead:['tenorsax','jd_orange'],riff:['vibes','z1_plucky'],color:['trumpet']}]"""
s=rep(old,new,'funk bands')

v='window.PBC_VERSION="v206";'
if s.count(v)!=1: print('version anchor');sys.exit(1)
s=s.replace(v,'window.PBC_VERSION="v207";')
io.open(p,'w',encoding='utf-8').write(s);print('patch94 ok')
