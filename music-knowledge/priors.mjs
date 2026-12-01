// One dataset reader. These are generation targets, not a composer or instrument model.
export function priors(index, seed=1, ids=index.rows.map(r=>r[0])) {
 if(index.schema!=='music-knowledge/index/1')throw Error('Unsupported vocabulary');
 let state=2166136261;for(const c of String(seed))state=Math.imul(state^c.charCodeAt(0),16777619)>>>0;
 const random=()=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
 const rows=index.rows.filter(r=>ids.includes(r[0])).map(r=>Object.fromEntries(index.columns.map((k,i)=>[k,r[i]])));
 if(!rows.length)throw Error('No selected profiles');
 const w=rows.map(()=>.05+random()**3), total=w.reduce((a,b)=>a+b,0); const avg=fn=>rows.reduce((a,r,i)=>a+w[i]*fn(r)/total,0);
 const norm=v=>{let s=v.reduce((a,b)=>a+b,0);return v.map(x=>s?x/s:0)};
 const vector=(k,n)=>norm(Array.from({length:n},(_,i)=>avg(r=>r[k][i])*(.9+.2*random())));
 const fold=b=>b>150?b/2:b<75?b*2:b; // pulse ambiguity; policy, not measured BPM
 const tempo=avg(r=>fold(r.tempo_candidates_bpm_periodicity[0][0]));
 return {schema:'music-knowledge/priors/1',seed:String(seed),referenceWeights:Object.fromEntries(rows.map((r,i)=>[r.id,w[i]/total])),tempoCandidateBpm:Math.round(tempo*(.94+.12*random())),tonic:Math.floor(random()*12),rootIntervalWeights:vector('root_motion_mod12',12),onsetsPerSecond:avg(r=>r.onsets_per_second),mix:{bandEdgesHz:index.band_edges_hz,bandPowerTargets:vector('band_power_fraction',index.band_edges_hz.length-1),rmsDbfs:avg(r=>r.rms_dbfs_p10_p50_p90[1]),dynamicRangeDb:avg(r=>r.rms_dbfs_p10_p50_p90[2]-r.rms_dbfs_p10_p50_p90[0]),crestDb:avg(r=>r.crest_db),sideEnergyFraction:avg(r=>r.side_energy_fraction)},limitations:['Pulse estimates can be half or double tempo','Root motion is a mixture-derived prior, not a chord progression','Mix targets are descriptive, not mastering requirements','No instrument identity or waveform is encoded']};
}
