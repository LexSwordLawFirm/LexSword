import {env,pipeline,InterruptableStoppingCriteria,TextStreamer} from '@huggingface/transformers';
env.allowLocalModels=false;
env.useBrowserCache=true;
import {setupOnnx} from './onnxRuntime.js';
setupOnnx(env);
let generator,stopping;
self.onmessage=async ({data})=>{
 const {id,type,messages,maxTokens=96}=data;
 try{
  if(type==='load'){
   const idModel=data.model==='light'?'onnx-community/SmolLM2-135M-Instruct-ONNX':'onnx-community/SmolLM2-360M-Instruct-ONNX';
   generator=await pipeline('text-generation',idModel,{
    device:'wasm',dtype:'q4',progress_callback:p=>{if(Number.isFinite(p.progress))self.postMessage({id,progress:Math.round(p.progress)});}
   });
   self.postMessage({id,result:true});
  }else if(type==='prompt'){
   if(!generator)throw Error('Model not loaded');
   stopping=new InterruptableStoppingCriteria();
   const streamer=new TextStreamer(generator.tokenizer,{skip_prompt:true,skip_special_tokens:true,callback_function:token=>self.postMessage({id,token})});
   const out=await generator(messages,{max_new_tokens:maxTokens,do_sample:false,repetition_penalty:1.15,no_repeat_ngram_size:4,return_full_text:false,stopping_criteria:stopping,streamer});
   const value=out[0]?.generated_text;
   self.postMessage({id,result:typeof value==='string'?value:value?.at(-1)?.content});
  }else if(type==='cancel'){stopping?.interrupt();}
 }catch(error){self.postMessage({id,error:String(error?.message||error)});}
};
