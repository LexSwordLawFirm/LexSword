// Kokoro inference stays off the UI thread. One model and one job per worker.
import {env} from '@huggingface/transformers';
import {KokoroTTS} from 'kokoro-js';
import {setupOnnx} from './onnxRuntime.js';

setupOnnx(env);
let model,loading=false,busy=false;
self.onmessage=async ({data})=>{
 const {id,type,text,gender,rate}=data;
 try{
   if(type==='load'){
     if(loading||busy)throw Error('Voice worker busy');
     loading=true;
     try{
       model ||= await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX',{
         dtype:'q8',device:'wasm',progress_callback:event=>{
           if(Number.isFinite(event.progress))self.postMessage({id,progress:Math.max(0,Math.min(100,Math.round(event.progress)))});
         }
       });
     }finally{loading=false;}
     self.postMessage({id,ok:true});
   }else if(type==='generate'){
     if(!model||busy||loading)throw Error('Voice not ready');
     busy=true;
     try{
       const result=await model.generate(text,{voice:gender==='male'?'am_michael':'af_heart',speed:Math.max(.65,Math.min(1.2,Number(rate)||.9))});
       const blob=await result.toBlob();
       if(!blob?.size)throw Error('Empty AI audio');
       self.postMessage({id,ok:true,blob});
     }finally{busy=false;}
   }
 }catch(error){self.postMessage({id,error:String(error?.message||error)});}
};
