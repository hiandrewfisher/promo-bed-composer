// Compose beds across every genre and write the musicianship report for each.
//   node scripts/musicianship-report.cjs [outDir]   -> outDir/musicianship.json, outDir/musicianship-summary.md
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..');
const load=require('../tests/harness/load.cjs'),voice=require('../tests/harness/voice.cjs');
const out=process.argv[2]||path.join(root,'reports');fs.mkdirSync(out,{recursive:true});
const {P,ctx:X}=load(root),M=X.PBCMusicianship;
const vb=voice(25.7),d=vb.getChannelData(0),H=Math.round(.025*vb.sampleRate),env=[];for(let i=0;i<d.length;i+=H){let q=0;for(let j=i;j<Math.min(d.length,i+H);j++)q+=d[j]*d[j];env.push(Math.sqrt(q/H))}const mx=Math.max(...env);env.forEach((v,i)=>env[i]=v/mx);
const A=P.analyze(env,[{start:0,end:vb.duration}],vb),chunk=JSON.parse(fs.readFileSync(path.join(root,'lib/c01.json')));
const beds=[];P.GENRES.forEach((g,i)=>{try{const c=X.__H.compose({seed:900+i*61,piece:chunk[(i*11)%chunk.length],genre:g.id,emotion:3,faith:.5,fidelity:.5,L:30,A});beds.push({genre:g.id,stars:3,musicianship:M.report(c,{L:30,voiceLen:A.len})})}catch(e){beds.push({genre:g.id,error:String(e.message)})}});
const ov=M.overview(beds.filter(b=>b.musicianship));fs.writeFileSync(path.join(out,'musicianship.json'),JSON.stringify({beds,overview:ov},null,1));
const ok=beds.filter(b=>b.musicianship),lines=['# Musicianship report','',`${ok.length} genres composed, ${beds.length-ok.length} failed.`,'','| genre | overall | melody | harmony | rhythm | form | arrangement | missing elements |','|---|---|---|---|---|---|---|---|'];
for(const b of ok){const s=b.musicianship.scores;lines.push(`| ${b.genre} | ${s.overall} | ${s.melody} | ${s.harmony} | ${s.rhythm} | ${s.form} | ${s.arrangement} | ${b.musicianship.summary.missing.join(', ')} |`)}
lines.push('','## Most common problems','',...(ov?.mostCommonProblems||[]).slice(0,12).map(p=>`- **${p.area}** (${p.beds} beds): ${p.issue} -> ${p.fix}`));
fs.writeFileSync(path.join(out,'musicianship-summary.md'),lines.join('\n'));
console.log(lines.slice(0,4).join('\n'),'\nmean overall',ov?.meanScores?.all?.overall);
if(beds.some(b=>b.error)){console.error('failed:',beds.filter(b=>b.error).map(b=>b.genre+': '+b.error).join('; '));process.exitCode=1}
