'use strict';
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('petAPI',{down:()=>ipcRenderer.send('pet-down'),up:()=>ipcRenderer.send('pet-up'),cancel:()=>ipcRenderer.send('pet-cancel'),menu:()=>ipcRenderer.send('pet-menu'),mask:v=>ipcRenderer.send('pet-mask',v),onFrame:fn=>ipcRenderer.on('pet-frame',(_e,v)=>fn(v)),onState:fn=>ipcRenderer.on('pet-state',(_e,v)=>fn(v)),onFacing:fn=>ipcRenderer.on('pet-facing',(_e,v)=>fn(v)),onOptions:fn=>ipcRenderer.on('pet-options',(_e,v)=>fn(v))});
