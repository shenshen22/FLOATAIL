'use strict';const {contextBridge,ipcRenderer}=require('electron');contextBridge.exposeInMainWorld('pickup',{collect:()=>ipcRenderer.send('overlay-collect')});
