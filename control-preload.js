'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('floatail',{release:a=>ipcRenderer.invoke('release-request',a),get:()=>ipcRenderer.invoke('control-get'),agent:a=>ipcRenderer.invoke('agent-request',a),action:a=>ipcRenderer.invoke('control-action',a),onUpdate:fn=>ipcRenderer.on('control-update',(_e,v)=>fn(v)),onNotice:fn=>ipcRenderer.on('control-notice',(_e,v)=>fn(v))});
