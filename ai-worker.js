// Local inference only. Source text is passed to this same-origin worker, not an API.
let engine;
self.onmessage=async ({data:m})=>{
 try{
  if(m.kind==='load'){
   const w=await import('https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.79/lib/index.js');
   const adapter=await navigator.gpu?.requestAdapter();
   if(!adapter)throw Error('WebGPU недоступен. Попробуй Chrome или Edge на компьютере.');
   const prefix=m.size==='3b'?'Qwen2.5-3B-Instruct':'Qwen2.5-1.5B-Instruct';
   const model= [adapter.features.has('shader-f16')?'q4f16_1':'q4f32_1','q4f32_1'].map(q=>prefix+'-'+q+'-MLC').find(id=>w.prebuiltAppConfig.model_list.some(x=>x.model_id===id));
   if(!model)throw Error('Нет совместимой сборки модели для этого GPU.');
   engine=await w.CreateMLCEngine(model,{initProgressCallback:p=>self.postMessage({kind:'progress',id:m.id,progress:p.progress,text:p.text})});
   self.postMessage({id:m.id,kind:'done',value:model});
  }else if(m.kind==='generate'){
   if(!engine)throw Error('Модель не загружена.');
   const out=await engine.chat.completions.create({messages:m.messages,temperature:0.2,max_tokens:700,response_format:{type:'json_object'}});
   self.postMessage({id:m.id,kind:'done',value:out.choices[0].message.content});
  }
 }catch(e){self.postMessage({id:m.id,kind:'error',message:String(e?.message||e)})}
};