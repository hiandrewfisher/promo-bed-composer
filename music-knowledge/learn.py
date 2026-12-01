"""Incremental reference analysis, storing aggregate descriptors, not audio or note sequences."""
import os
os.environ['OPENBLAS_NUM_THREADS']='1'
import numpy as np
from scipy import fft,signal,ndimage
from pathlib import Path
import subprocess,sys,json,hashlib,re
SR=22050; N=4096; H=512; R=SR/H; F=np.fft.rfftfreq(N,1/SR); W=np.hanning(N).astype('f'); B=[20,60,120,250,500,1000,2000,4000,8000,11025]; NOTES='C C# D D# E F F# G G# A A# B'.split(); M=np.rint(69+12*np.log2(np.maximum(F,1)/440)).astype(int)
KEY=np.array([[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],[6.33,2.68,3.52,5.38,2.60,3.53,2.54,4.75,3.98,2.69,3.34,3.17]])
TRI=np.array([np.roll(np.eye(12)[[0,t,7]].sum(0),i) for t in [4,3] for i in range(12)])
def rv(x):return np.round(np.asarray(x,dtype='d'),5).tolist()
def q(x):return rv(np.quantile(x,[.1,.5,.9]))
def norm(x):return x/max(np.sum(x),1e-12)
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()[:16]
def learn(p):
 x=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-vn','-threads','1','-ar',str(SR),'-ac','2','-f','f32le','-']),'<f4').reshape(-1,2); m=x.mean(1);s=(x[:,0]-x[:,1])*.5
 v=np.lib.stride_tricks.sliding_window_view(np.pad(m,(N//2,N//2)),N)[::H]; A=np.concatenate([abs(fft.rfft(v[i:i+256]*W,axis=1)) for i in range(0,len(v),256)]); P=A*A; bp=np.stack([P[:,(F>=a)&(F<b)].sum(1) for a,b in zip(B[:-1],B[1:])],1);del P
 rms=np.mean(x*x,axis=1);w=SR//2;db=10*np.log10(np.maximum(rms[:len(rms)//w*w].reshape(-1,w).mean(1),1e-14));L=np.log1p(A/(np.median(A)+1e-5));D=np.maximum(np.diff(L,axis=0,prepend=L[:1]),0);del L
 flux=np.stack([D[:,(F>=a)&(F<b)].mean(1) for a,b in [(30,180),(180,1800),(1800,10000)]],1);del D
 o=ndimage.gaussian_filter1d(flux.mean(1),.6);o=np.maximum(o-ndimage.median_filter(o,size=17),0);ac=signal.correlate(o-o.mean(),o-o.mean(),mode='full',method='fft')[len(o)-1:];ac/=max(ac[0],1e-12);lags=np.arange(int(R*60/200),int(R*60/55)+1);c=np.intersect1d(lags,signal.find_peaks(ac)[0]);c=c if len(c) else lags;b=int(c[np.argmax(ac[c])]);phase=np.argmax(np.bincount(np.arange(len(o))%b,weights=o,minlength=b));ix=np.floor(((np.arange(len(o))-phase)%b)*8/b).astype(int);on=signal.find_peaks(o,prominence=max(np.std(o)*.8,1e-6),distance=3)[0];nearest=((on-phase+b/8)%(b/4))-b/8
 pk=np.pad((A[:,1:-1]>A[:,:-2])&(A[:,1:-1]>A[:,2:]),((0,0),(1,1))); weights=np.sqrt(A)*pk;valid=(F>=65)&(F<=3500);C=np.stack([weights[:,valid&(M%12==j)].sum(1) for j in range(12)],1);del weights;C/=np.maximum(C.sum(1,keepdims=True),1e-10);chroma=C.mean(0);z=chroma-chroma.mean();scores=[float(np.dot(z,np.roll(t-t.mean(),i))/(np.linalg.norm(z)*np.linalg.norm(t-t.mean())+1e-12)) for t in KEY for i in range(12)];k=np.argsort(scores)[::-1];chords=np.array([np.argmax(TRI@C[t:t+2*b].mean(0)) for t in range(0,len(C),2*b)]);trans=norm(np.bincount(np.diff(chords)%12,minlength=12));profiles=[]
 for i in range(0,len(A),6):
  a=A[i];peaks=np.flatnonzero(pk[i]&(F>=80)&(F<=900));peaks=peaks[np.argsort(a[peaks])[-3:]]
  for j in peaks:
   if a[j]<.13*a.max():continue
   f=F[j];hs=[]
   for h in range(1,9):
    t=int(round(h*f*N/SR));r=max(1,int(t*.009));hs.append(float(a[max(0,t-r):min(len(a),t+r+1)].max(initial=0)))
   hs=np.array(hs)
   if sum(hs[1:]>hs[0]*.08)>=2:profiles.append((f,norm(hs)))
 prof=[]
 for lo,hi in [(80,160),(160,320),(320,640),(640,900)]:
  a=np.array([v for f,v in profiles if lo<=f<hi]);
  if len(a):prof.append({'range_hz':[lo,hi],'n':len(a),'weights':rv(np.median(a,0)),'iqr':rv(np.quantile(a,.75,0)-np.quantile(a,.25,0))})
 centroid=(A@F.astype('f'))/np.maximum(A.sum(1),1e-10);flat=np.exp(np.mean(np.log(A+1e-8),1))/np.maximum(A.mean(1),1e-10);side=np.sum(s*s)/max(np.sum(s*s+m*m),1e-12);seg=np.array([[10*np.log10(max(bp[t:t+round(8*R)].sum(1).mean(),1e-12)),centroid[t:t+round(8*R)].mean(),o[t:t+round(8*R)].mean()] for t in range(0,len(A),round(8*R))]);name=re.sub(r' Artlist(?:\s*\(\d+\))?$','',p.stem).replace('---',' - ');title,artist=name.rsplit(' by ',1) if ' by ' in name else (name,'unknown')
 return {'title':title,'artist':artist,'seconds':round(len(x)/SR,2),'rhythm':{'bpm':round(60*R/b,2),'periodicity':round(float(ac[b]),4),'alternatives':[[round(60*R/int(j),2),round(float(ac[j]),4)] for j in sorted(c,key=lambda j:ac[j],reverse=True)[:3]],'onsets_per_second':round(len(on)*SR/len(x),3),'grid_deviation_ms':q(abs(nearest)*1000/R) if len(on) else None,'beat_flux':rv([norm(np.bincount(ix,weights=flux[:,j],minlength=8)) for j in range(3)])},'harmony':{'key_candidate':NOTES[k[0]%12]+(' minor' if k[0]>=12 else ' major'),'correlation':round(scores[k[0]],4),'margin':round(scores[k[0]]-scores[k[1]],4),'chroma':rv(chroma),'major_triad_fraction':round(float(np.mean(chords<12)),4),'root_motion':rv(trans)},'production':{'band_power':rv(norm(bp.sum(0))),'rms_dbfs':q(db),'crest_db':round(float(20*np.log10(max(abs(x).max(),1e-12)/np.sqrt(max(np.mean(rms),1e-14)))),3),'side_energy':round(float(side),5),'lr_correlation':round(float(np.corrcoef(x.T)[0,1]),5),'centroid_hz':q(centroid),'flatness':q(flat),'section_change_median':rv(np.median(abs(np.diff(seg,axis=0)),axis=0)) if len(seg)>1 else [0,0,0]},'harmonic_observations':prof}
def main():
 out=Path(sys.argv[1]);d=json.loads(out.read_text()) if out.exists() else {'schema':'music-knowledge/1','analysis':{'sample_rate':SR,'fft':N,'hop':H,'band_edges_hz':B,'pitch_class_order':NOTES,'quantiles':[.1,.5,.9],'beat_flux_bands_hz':[[30,180],[180,1800],[1800,10000]],'root_motion_order':list(range(12)),'limitations':['tempo and key candidates, not transcription','harmonic observations from mixture, not isolated instruments','grid deviation is not musician timing','section changes are not arrangement labels']},'recordings':{}}
 from concurrent.futures import ProcessPoolExecutor
 files={digest(p):p for p in map(Path,sys.argv[2:])}; files={h:p for h,p in files.items() if h not in d['recordings']}
 with ProcessPoolExecutor(max_workers=min(3,os.cpu_count() or 1)) as pool:
  for h,a in zip(files,pool.map(learn,files.values())):
   d['recordings'][h]=a;tmp=out.with_suffix('.tmp');tmp.write_text(json.dumps(d,indent=2,allow_nan=False));tmp.replace(out);print(a['title'],a['rhythm']['bpm'],a['harmony']['key_candidate'],flush=True)
def export_index(d):
 rows=[]
 for k,a in d['recordings'].items():
  r,h,v=a['rhythm'],a['harmony'],a['production'];rows.append([k,a['title'],a['artist'],a['seconds'],r['alternatives'],r['onsets_per_second'],h['key_candidate'],h['margin'],v['rms_dbfs'],v['crest_db'],v['side_energy'],[round(x,5) for x in v['band_power']],v['centroid_hz'],sum(z['n'] for z in a['harmonic_observations']),[round(x,4) for x in h['root_motion']],[[z['range_hz'][0],z['n'],z['weights']] for z in a['harmonic_observations']]])
 return {'schema':'music-knowledge/index/1','band_edges_hz':d['analysis']['band_edges_hz'],'columns':['id','title','artist','seconds','tempo_candidates_bpm_periodicity','onsets_per_second','key_candidate','key_margin','rms_dbfs_p10_p50_p90','crest_db','side_energy_fraction','band_power_fraction','centroid_hz_p10_p50_p90','harmonic_observation_count','root_motion_mod12','harmonic_profiles_low_hz_n_weights'],'limitations':d['analysis']['limitations'],'rows':rows}
if __name__=='__main__':
 main();p=Path(sys.argv[1]);p.with_name('index.json').write_text(json.dumps(export_index(json.loads(p.read_text())),separators=(',',':'))+'\n')
