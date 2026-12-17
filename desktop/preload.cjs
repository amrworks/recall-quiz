const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('recallNative',{
 request:(kind,payload)=>ipcRenderer.invoke('recall:request',kind,payload),
 cancel:()=>ipcRenderer.invoke('recall:cancel'),
 onProgress:(fn)=>{const listener=(_,data)=>fn(data);ipcRenderer.on('recall:progress',listener);return ()=>ipcRenderer.removeListener('recall:progress',listener)},
 installHelp:()=>ipcRenderer.invoke('recall:install-help')
});
