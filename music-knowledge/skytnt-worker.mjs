/* Browser inference worker. No model inference on the UI thread. */
import {readModel} from './skytnt-compact-cache.mjs?v=1';
import {generate} from './skytnt-inference.mjs?v=2';
let loaded=null,busy=false;
async function init(){if(loaded)return loaded;const root='https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/';const ort=await import(root+'ort.wasm.min.mjs');ort.env.wasm.wasmPaths=root;ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;
 self.postMessage({stage:'Loading cached SkyTNT INT4 composition transformer'});
 const options={executionProviders:['wasm'],graphOptimizationLevel:'all'};let base,token;
 try{base=await ort.InferenceSession.create(await readModel('model_base.onnx'),options);token=await ort.InferenceSession.create(await readModel('model_token.onnx'),options);loaded={ort,base,token};return loaded}catch(e){await base?.release?.();await token?.release?.();throw e}}
self.onmessage=async e=>{const {id,opts}=e.data;if(busy){self.postMessage({id,error:'Composer worker busy'});return}busy=true;try{const {ort,base,token}=await init(),score=await generate(ort,base,token,opts,p=>self.postMessage({id,progress:p}));self.postMessage({id,score})}catch(err){self.postMessage({id,error:String(err?.message||err)})}finally{busy=false}};
