// A speech-like test read: syllable bursts at ~4.5/s with a gliding ~130 Hz pitch, phrase pauses every 2.5–4 s.
module.exports=function voice(len,sr=22050,seed=7){
 let s=seed;const R=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};
 const N=Math.floor(len*sr),x=new Float32Array(N);let t=0.15,ph=0;
 while(t<len-0.3){const phrase=2.5+R()*1.5,end=Math.min(len-0.2,t+phrase);
  for(let u=t;u<end;u+=0.16+R()*0.12){const d=0.10+R()*0.08,f0=110+40*Math.sin(u*1.3)+R()*15;
   for(let i=Math.floor(u*sr);i<Math.min(N,Math.floor((u+d)*sr));i++){const q=(i/sr-u)/d,env=Math.sin(Math.PI*q);ph+=2*Math.PI*f0/sr;
    x[i]+=env*0.3*(Math.sin(ph)+0.5*Math.sin(2*ph)+0.3*Math.sin(3*ph)+0.15*Math.sin(5*ph))}}
  t=end+0.35+R()*0.45}
 return{sampleRate:sr,length:N,duration:N/sr,numberOfChannels:1,getChannelData:()=>x};
};
