const {app,BrowserWindow,ipcMain,protocol,net,shell}=require('electron');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const {existsSync}=require('node:fs');
const BASE='http://127.0.0.1:11434';
const MODELS={ '1b':'qwen2.5:1.5b','3b':'qwen2.5:3b','7b':'qwen2.5:7b' };
let win,controller,model;
protocol.registerSchemesAsPrivileged([{scheme:'recall',privileges:{standard:true,secure:true,supportFetchAPI:true,corsEnabled:true,stream:true}}]);
function trusted(e){return e.sender===win?.webContents&&e.senderFrame?.url==='recall://app/index.html'}
function requireTrusted(e){if(!trusted(e))throw Error('Unauthorized request')}
async function local(route,body,signal){
 let res;
 try{res=await fetch(BASE+route,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:undefined,body:body?JSON.stringify(body):undefined,signal,redirect:'error'})}
 catch(e){if(signal.aborted)throw Error('Остановлено');throw Error('Не удалось подключиться к Ollama. Установи Ollama и запусти её на компьютере.')}
 if(!res.ok)throw Error('Ollama: '+(await res.text()).slice(0,400));
 return res;
}
function progress(e,f,text){if(!e.sender.isDestroyed())e.sender.send('recall:progress',{progress:f,text})}
async function pull(e,name,signal){
 const res=await local('/api/pull',{model:name,stream:true},signal);
 const reader=res.body.getReader(),decoder=new TextDecoder();let pending='',done=false;
 function line(str){if(!str.trim())return;const j=JSON.parse(str);if(j.error)throw Error(j.error);if(j.status==='success')done=true;progress(e,j.total?j.completed/j.total:0,j.total?'Скачивание модели '+Math.round(j.completed/1048576)+' / '+Math.round(j.total/1048576)+' МБ':j.status)}
 try{while(true){const r=await reader.read();if(r.done)break;pending+=decoder.decode(r.value,{stream:true});const lines=pending.split('\n');pending=lines.pop();for(const l of lines)line(l)}pending+=decoder.decode();line(pending);if(!done)throw Error('Загрузка модели не завершилась.')}
 finally{await reader.cancel().catch(()=>{})}
}
const schema={type:'object',required:['items'],properties:{items:{type:'array',minItems:1,maxItems:4,items:{type:'object',required:['id','question','answer','distractors','explanation'],properties:{id:{type:'string'},question:{type:'string'},answer:{type:'string'},distractors:{type:'array',items:{type:'string'},maxItems:3},explanation:{type:'string'}}}}}};
ipcMain.handle('recall:request',async(e,kind,payload)=>{
 requireTrusted(e);if(controller)throw Error('Другая операция ещё выполняется.');
 const c=new AbortController();controller=c;const timer=setTimeout(()=>c.abort(),kind==='load'?60*60*1000:15*60*1000);
 try{
  if(kind==='load'){
   const name=MODELS[payload?.size];if(!name)throw Error('Неизвестная модель');
   model=null;progress(e,0,'Проверка Ollama…');
   const list=await (await local('/api/tags',null,c.signal)).json();
   if(!list.models?.some(m=>m.name===name||m.model===name))await pull(e,name,c.signal);
   progress(e,0.98,'Подготовка модели…');
   model=name;return name;
  }
  if(kind!=='generate'||!model)throw Error('Модель не выбрана.');
  const messages=payload?.messages;
  if(!Array.isArray(messages)||messages.length!==2||messages.some((m,i)=>m?.role!==['system','user'][i]||typeof m.content!=='string'||m.content.length>45000))throw Error('Некорректный запрос');
  const res=await local('/api/chat',{model,messages:messages.map(({role,content})=>({role,content})),stream:false,format:schema,keep_alive:'30m',options:{temperature:0.2,num_ctx:8192,num_predict:1800}},c.signal);
  const data=await res.json();
  if(!data.message?.content)throw Error('Модель вернула пустой ответ');
  return data.message.content;
 }finally{clearTimeout(timer);if(controller===c)controller=null}
});
ipcMain.handle('recall:cancel',e=>{requireTrusted(e);controller?.abort()});
ipcMain.handle('recall:install-help',e=>{requireTrusted(e);return shell.openExternal('https://ollama.com/download')});
app.whenReady().then(()=>{
 const root=path.join(__dirname,'app');
 protocol.handle('recall',req=>{
  const u=new URL(req.url);if(u.hostname!=='app')return new Response('Not found',{status:404});
  let file;try{file=path.resolve(root,'.'+decodeURIComponent(u.pathname))}catch{return new Response('Bad request',{status:400})}
  if(!file.startsWith(root+path.sep)||!existsSync(file))return new Response('Not found',{status:404});
  return net.fetch(pathToFileURL(file).href);
 });
 win=new BrowserWindow({width:1020,height:820,minWidth:380,minHeight:520,title:'Recall Desktop',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',e=>e.preventDefault());
 win.on('closed',()=>{controller?.abort();win=null});
 win.loadURL('recall://app/index.html');
});
app.on('window-all-closed',()=>app.quit());
