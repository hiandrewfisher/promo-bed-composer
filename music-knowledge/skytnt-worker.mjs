/* One resident model pair, one worker. Prefer hardware GPU; retain the same weights on CPU if unsupported. */
import {readModel} from './skytnt-compact-cache.mjs?v=2';
import {generate} from './skytnt-inference.mjs?v=4';
const root='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
let loaded=null,busy=false,ort,preferCPU=false;
const announce=stage=>self.postMessage({stage});
async function dispose(){if(!loaded)return;await Promise.allSettled([loaded.base.release(),loaded.token.release()]);loaded=null}
async function init(cpuOnly=false){if(loaded)return loaded;
 ort??=await import(root+'ort.webgpu.min.mjs');
 ort.env.wasm.wasmPaths=root;ort.env.wasm.numThreads=self.crossOriginIsolated?Math.min(8,Math.max(1,(navigator.hardwareConcurrency||2)-1)):1;ort.env.wasm.proxy=false;ort.env.logLevel='error';
 const gpu=!cpuOnly&&!preferCPU&&!!navigator.gpu;
 for(const backend of gpu?['webgpu','wasm']:['wasm']){
  let base,token;try{
   announce('Loading cached SkyTNT INT4 · '+backend.toUpperCase());
   const config={executionProviders:[backend],graphOptimizationLevel:'all'};
   const make=async(name,layers,output)=>{const options={...config};if(backend==='webgpu')options.preferredOutputLocation=Object.fromEntries([[output,'cpu'],...Array.from({length:layers},(_,i)=>['key','value'].map(k=>['present.'+i+'.'+k,'gpu-buffer'])).flat()]);return ort.InferenceSession.create(await readModel(name),options)};
   base=await make('model_base.onnx',12,'hidden');token=await make('model_token.onnx',3,'y');
   loaded={ort,base,token,backend};announce('SkyTNT · '+backend.toUpperCase()+(backend==='wasm'?' · '+ort.env.wasm.numThreads+' CPU threads':''));return loaded
  }catch(e){await Promise.allSettled([base?.release(),token?.release()]);if(backend==='wasm')throw e;announce('WebGPU unavailable; same INT4 model on WASM · '+String(e.message||e).slice(0,120))}
 }
}
self.onmessage=async e=>{const {id,opts}=e.data;if(busy){self.postMessage({id,error:'Composer worker busy'});return}busy=true;try{
 let model=await init(!!opts.cpuOnly),score,advanced=false;const progress=p=>{advanced||=p.events>0;self.postMessage({id,progress:p})};
 try{score=await generate(model.ort,model.base,model.token,opts,progress)}catch(err){if(model.backend!=='webgpu'||advanced)throw err;preferCPU=true;announce('WebGPU failed before first note; switching once to WASM');await dispose();model=await init(true);score=await generate(model.ort,model.base,model.token,opts,progress)}
 self.postMessage({id,score:{...score,backend:model.backend}})
 }catch(err){self.postMessage({id,error:String(err?.message||err)})}finally{busy=false}};
