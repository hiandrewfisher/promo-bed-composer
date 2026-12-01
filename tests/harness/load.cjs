// Load the app's scripts in page order into one VM context with browser stubs.
const fs=require('fs'),vm=require('vm'),path=require('path');
module.exports=function load(root){
 const h=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const deep=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':k==='then'?undefined:k==='length'?0:deep(),apply:()=>deep(),construct:()=>deep(),set:()=>true});
 const store={};
 const ctx={console:{log(){},warn(){},info(){},error(){},debug(){}},structuredClone,URL,TextEncoder,TextDecoder,setTimeout,clearTimeout,setInterval:(f,ms,...a)=>{const t=setInterval(f,ms,...a);t.unref&&t.unref();return t},clearInterval,Option:function(){return deep()},Image:function(){return deep()},queueMicrotask,performance:{now:()=>Date.now(),memory:{}},
  location:{protocol:'https:',hostname:'composer.test',href:'https://composer.test/',search:'',hash:''},
  localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}},
  navigator:{userAgent:'node',hardwareConcurrency:4,clipboard:{writeText(){}}},
  fetch:async u=>{const f=path.join(root,new URL(String(u),'https://composer.test/').pathname.replace(/^\//,''));if(!fs.existsSync(f))return{ok:false,status:404,json:async()=>{throw new Error('404')},text:async()=>''};const b=fs.readFileSync(f);return{ok:true,status:200,json:async()=>JSON.parse(b),text:async()=>b.toString(),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.length)}},
  requestAnimationFrame:()=>0,cancelAnimationFrame(){},matchMedia:()=>({matches:false,addEventListener(){}}),
  addEventListener(){},removeEventListener(){},getComputedStyle:()=>deep(),
  AudioContext:function(){return deep()},OfflineAudioContext:function(){return deep()},Worker:function(){return deep()},Blob:function(){},
  indexedDB:deep(),caches:deep(),crypto:require('crypto').webcrypto};
 ctx.document=deep();ctx.window=ctx;ctx.self=ctx;ctx.globalThis=ctx;
 ctx.PBCKnowledge=require(path.join(root,'music-knowledge/compact.mjs'));
 vm.createContext(ctx);
 const errs=[];
 vm.runInContext(fs.readFileSync(path.join(root,'vendor/tonal.min.js'),'utf8'),ctx);
 const re=/<script([^>]*)>([\s\S]*?)<\/script>/g;let m,i=0;
 while((m=re.exec(h))){const src=(m[1].match(/src="([^"?]+)/)||[])[1];let code=src?fs.readFileSync(path.join(root,src),'utf8'):m[2];if(!src&&code.includes('async function render(o,onStep){'))code=code.replace('async function render(o,onStep){','window.__H={humanRealismScore,FAMOF,compose,deepPack,sfzLoad,sfzSet,deepBank,deepSet,SFZV,SFZP};async function render(o,onStep){');
  try{vm.runInContext(code,ctx,{filename:src||('inline'+i)})}catch(e){errs.push((src||'inline'+i)+': '+String(e.message).slice(0,120))}i++}
 return {ctx,errs,P:ctx.PBC};
};
