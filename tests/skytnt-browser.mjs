/* Chromium smoke test using the actual ONNX Runtime Web WASM engine. */
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {resolve,extname,join} from 'node:path';
const root=resolve(process.cwd()),models=resolve(process.argv[2]||'');
const types={'.mjs':'text/javascript','.js':'text/javascript','.wasm':'application/wasm','.json':'application/json','.html':'text/html'};
const server=createServer(async(req,res)=>{
 try{const pathname=new URL(req.url,'http://localhost').pathname;
 if(pathname==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Compact model test</title>');return}
 const p=pathname.startsWith('/weights/')?join(models,pathname.slice(9)):join(root,pathname);
 const info=await stat(p);res.writeHead(200,{'Content-Type':types[extname(p)]||'application/octet-stream','Content-Length':info.size});createReadStream(p).pipe(res)
 }catch(e){res.writeHead(404);res.end(String(e))}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try{browser=await chromium.launch({headless:true,args:['--no-sandbox']});const page=await browser.newPage();page.on('console',m=>console.log('BROWSER',m.text()));page.on('pageerror',e=>console.error('PAGEERROR',e.message));
await page.goto('http://127.0.0.1:'+server.address().port);
const result=await page.evaluate(async()=>{
 const ort=await import('/node_modules/onnxruntime-web/dist/ort.wasm.min.mjs');
 const {generate}=await import('/music-knowledge/skytnt-inference.mjs');
 const {fit,validate,apply}=await import('/music-knowledge/skytnt-score.mjs');
 ort.env.wasm.wasmPaths=location.origin+'/node_modules/onnxruntime-web/dist/';ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;
 const config={executionProviders:['wasm'],graphOptimizationLevel:'all'};
 const load=async name=>ort.InferenceSession.create(new Uint8Array(await (await fetch('/weights/'+name)).arrayBuffer()),config);
 const start=performance.now(),base=await load('model_base.onnx'),token=await load('model_token.onnx'),loaded=performance.now();
 try{const opts={seed:48271,bpm:110,key:0,major:true,beats:8,maxEvents:160,programs:[0,33,48,24],drums:false,family:0},s=await generate(ort,base,token,opts,p=>console.log('PROGRESS '+JSON.stringify(p))),p=fit(validate(s,opts),8,0),roles={lead:{name:'lead',kind:'bow',reg:[55,82]},bass:{name:'bass',kind:'bass',reg:[28,52]},keys:{name:'keys',kind:'piano',reg:[43,72]},pad:{name:'pad',kind:'pad',reg:[45,69]}},ev=[],dr=[],a=apply(ev,dr,{plan:p,roles});if(!a.melody||!a.bass||!ev.every(n=>n.learned&&n.m%12===n.sourcePitch%12))throw Error('Browser score cast invalid');return{loadMs:Math.round(loaded-start),inferenceMs:Math.round(performance.now()-loaded),events:s.events,coverage:s.coverage,parts:a.parts}}finally{await base.release();await token.release()}
});console.log('BROWSER_PASS',JSON.stringify(result));
}finally{await browser?.close();await new Promise(r=>server.close(r))}
