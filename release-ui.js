'use strict';
(()=>{
 const $=id=>document.getElementById(id),check=$('release-login'),status=$('release-status');
 let busy=false;
 async function run(type,value){
   if(busy)return;busy=true;
   for(const id of ['release-export','release-import','release-log','release-login'])$(id).disabled=true;
   try{const r=await window.floatail.release({type,value});if(!r?.ok)throw Error(r?.error||'無法操作。');check.checked=r.login===true;check.dataset.available=String(r.loginAvailable===true);$('release-login-note').textContent=r.loginAvailable?'開機自動啟動可隨時取消。':'僅 Windows 正式安裝版支援（免安裝版不會新增登入項目）。';status.textContent=r.message||'';}catch(e){status.textContent=e.message;try{const r=await window.floatail.release({type:'status'});check.checked=r.login===true;check.dataset.available=String(r.loginAvailable===true);}catch{}}finally{busy=false;for(const id of ['release-export','release-import','release-log'])$(id).disabled=false;check.disabled=check.dataset.available!=='true';}
 }
 check.onchange=()=>run('login',check.checked);
 $('release-export').onclick=()=>run('export');
 $('release-import').onclick=()=>run('import');
 $('release-log').onclick=()=>run('log');
 run('status');
})();
