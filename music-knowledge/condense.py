import json,numpy as np
import sys
from scipy.cluster.vq import kmeans2
from pathlib import Path
p=Path(__file__).parent; d=json.loads((p/'vocabulary.json').read_text()); rows=list(d['recordings'].values())
def fold(b):return b/2 if b>150 else b*2 if b<75 else b
def features(a):
 r,h,m=a['rhythm'],a['harmony'],a['production'];return [fold(r['bpm']),r['periodicity'],r['onsets_per_second'],m['rms_dbfs'][1],m['rms_dbfs'][2]-m['rms_dbfs'][0],m['crest_db'],m['side_energy'],*m['band_power'],m['centroid_hz'][1],h['major_triad_fraction']]
previous=json.loads((p/'model.json').read_text()) if (p/'model.json').exists() else {}
old_temporal=previous.get('temporal')
x=np.array(list(map(features,rows))); z=(x-x.mean(0))/np.maximum(x.std(0),1e-9); _,labels=kmeans2(z,8,minit='++',seed=42,iter=50); groups=[]
for i in sorted(set(labels)):
 a=[r for r,l in zip(rows,labels) if l==i]; v=x[labels==i]; groups.append({'n':len(a),'center':v.mean(0).round(5).tolist(),'variation':v.std(0).round(5).tolist(),'root':np.mean([r['harmony']['root_motion'] for r in a],0).round(5).tolist(),'groove':np.mean([r['rhythm']['beat_flux'] for r in a],0).round(5).tolist(),'harmonics':[[lo,sum(t['n'] for t in ts),np.average([t['weights'] for t in ts],axis=0,weights=[t['n'] for t in ts]).round(5).tolist()] for lo in [80,160,320,640] if (ts:=[t for r in a for t in r['harmonic_observations'] if t['range_hz'][0]==lo])]})
compiled={'schema':'music-knowledge/compact/1','count':len(rows),'fields':['tempo','periodicity','onsets','rms','dynamicRange','crest','side',*[f'band{i}' for i in range(9)],'centroid','majorFraction'],'bands':d['analysis']['band_edges_hz'],'groups':groups}
# Never silently erase temporal knowledge during offline rebuilding.
if old_temporal:
 if previous.get('count')!=len(rows) or previous.get('groups')!=groups:raise ValueError('Temporal model must be recompiled from matching full-recording analysis before changing family membership')
 compiled['temporal']=old_temporal
(p/'model.json').write_text(json.dumps(compiled,separators=(',',':'))+'\n');print([g['n'] for g in groups]);print(sum(t['n'] for a in rows for t in a['harmonic_observations']))
# One owner for joint behavior fitting: the same native JS module used at runtime.
import subprocess
subprocess.run(['node','--input-type=module','-e', "import fs from 'node:fs'; import {fitBehaviors} from './compact.mjs'; const v=JSON.parse(fs.readFileSync('vocabulary.json','utf8')),m=JSON.parse(fs.readFileSync('model.json','utf8')); m.behavior=fitBehaviors(v,m); fs.writeFileSync('model.json',JSON.stringify(m)+'\\n');"],cwd=p,check=True)
