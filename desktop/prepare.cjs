const fs=require('node:fs'),path=require('node:path');
const root=__dirname,output=path.join(root,'app');
fs.rmSync(output,{recursive:true,force:true});fs.mkdirSync(output,{recursive:true});
let h=fs.readFileSync(path.join(root,'..','index.html'),'utf8');
function p(a,b){if(!h.includes(a))throw Error('Desktop adapter needs update: '+a.slice(0,90));h=h.replace(a,b)}
function block(a,b,v){const i=h.indexOf(a),j=h.indexOf(b,i);if(i<0||j<0)throw Error('Desktop adapter needs update: '+a);h=h.slice(0,i)+v+'\n'+h.slice(j)}
p('<head>','<head><meta http-equiv="Content-Security-Policy" content="default-src &#39;self&#39;; script-src &#39;self&#39; &#39;unsafe-inline&#39; &#39;wasm-unsafe-eval&#39;; style-src &#39;self&#39; &#39;unsafe-inline&#39;; img-src &#39;self&#39; data: blob:; font-src &#39;self&#39; data:; worker-src &#39;self&#39; blob:; connect-src &#39;self&#39;; object-src &#39;none&#39;; base-uri &#39;none&#39;">');
p('<title>Recall — тренажёр по конспектам</title>','<title>Recall Desktop</title>');
p('Учись по своим материалам','Desktop · локальный AI');
p('Qwen получает исходный пункт, тему и соседние пункты. Он составляет самостоятельный вопрос и подходящие варианты. Случайные варианты из других вопросов отключены. Без API и регистрации. AI требует WebGPU и скачивания модели (примерно 1–2 ГБ или больше); на слабых устройствах может не запуститься.','Qwen работает через Ollama на компьютере, без WebGPU, аккаунта или облака. Модель скачивается один раз. Пакетная обработка и повторное использование модели ускоряют генерацию. Сначала выбери один раздел, если база большая.');
p('<option value="1b">Qwen 2.5 1.5B — для слабых устройств</option>','<option value="1b">Qwen 2.5 1.5B — быстрее (около 1 ГБ)</option><option value="7b">Qwen 2.5 7B — выше качество (около 4,7 ГБ)</option>');
p('<p id="aiSummary" class="small"></p>','<p id="aiSummary" class="small"></p><p class="small">Для AI необходимо один раз установить и запустить Ollama. <button id="ollamaHelp" class="btn subtle" style="padding:4px 8px">Скачать Ollama</button></p>');
h=h.replaceAll('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/','./pdfjs/');
h=h.replaceAll('navigator.gpu','window.recallNative');
p("aiWorker=new Worker('./ai-worker.js',{type:'module'});","aiWorker={terminate:()=>window.recallNative.cancel().catch(()=>{})};");
p("m=>aiProgress(m.progress,'Загрузка и подготовка модели… '+Math.round((m.progress||0)*100)+'%'),180000","m=>aiProgress(m.progress,m.text||'Подготовка модели…'),3600000");
p("for(let i=0;i<cards.length&&!aiCancelled;i++){\n   const batch=cards.slice(i,i+1);","for(let i=0;i<cards.length&&!aiCancelled;){\n   const batch=cards.slice(i,i+4);i+=batch.length;");
p("aiMessages(batch,true)","aiMessages([c],true)");
p('Составь один самостоятельный вопрос на языке источника, заканчивающийся ?.','Для КАЖДОГО id из входного массива составь ровно один самостоятельный вопрос на языке источника, заканчивающийся ?. Верни столько элементов, сколько входных записей, сохраняя id.');
h=h.replaceAll(",null,180000)",",null,900000)");
p("if(!window.recallNative&&!aiBusy)$('aiStatus').textContent='WebGPU недоступен. Выбери быстрый режим самопроверки или открой Chrome / Edge на совместимом компьютере.';","if(!window.recallNative&&!aiBusy)$('aiStatus').textContent='Локальный модуль недоступен. Запусти Recall Desktop.';");
block('function aiRequest(kind,payload,onProgress,timeout){','function aiParse(raw){',`function aiRequest(kind,payload,onProgress,timeout){
 return new Promise((resolve,reject)=>{
  let finished=false,off=()=>{},timer;
  const end=(err,val)=>{if(finished)return;finished=true;clearTimeout(timer);off();aiAbort=null;err?reject(err):resolve(val)};
  aiAbort=()=>{window.recallNative.cancel().catch(()=>{});end(Error('Остановлено'))};
  const arm=()=>{clearTimeout(timer);timer=setTimeout(()=>{window.recallNative.cancel().catch(()=>{});end(Error('Ollama не отвечает.'))},timeout)};
  off=window.recallNative.onProgress(m=>{arm();onProgress?.(m)});
  arm();window.recallNative.request(kind,payload).then(v=>end(null,v),e=>end(e));
 });
}
$('ollamaHelp').onclick=()=>window.recallNative.installHelp();
`);
const js=h.match(/<script>([\s\S]*)<\/script>/)[1];new Function(js);
fs.writeFileSync(path.join(output,'index.html'),h);
const pdfRoot=path.join(root,'node_modules','pdfjs-dist');
for(const dir of ['build','cmaps','standard_fonts'])fs.cpSync(path.join(pdfRoot,dir),path.join(output,'pdfjs',dir),{recursive:true});
console.log('Recall Desktop prepared; inline JavaScript syntax checked.');
