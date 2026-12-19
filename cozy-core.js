/* V0.8 shared UI/audio helpers, usable by Node tests and local renderers. */
(function(root){'use strict';
const tracks=['rain','ocean','forest','fire'];
const clamp=(v,lo,hi)=>Number.isFinite(Number(v))?Math.max(lo,Math.min(hi,Number(v))):lo;
function gains(mix,master){const values=tracks.map(k=>clamp(mix?.[k],0,100)),sum=values.reduce((a,b)=>a+b,0),gain=clamp(master,0,100)/100*.85/Math.max(100,sum);return Object.fromEntries(tracks.map((k,i)=>[k,values[i]*gain]));}
function approach(from,to,delta=.045){return Math.abs(to-from)<=delta?to:from+Math.sign(to-from)*delta;}
function clock(ms){const s=Math.max(0,Math.ceil((Number(ms)||0)/1000));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');}
function scene(data){const w=data?.wellness||{},s=w.session,g=data?.game;const activity=s?({breath:'呼吸練習',focus:'專注計時',rest:'放空休息'}[s.kind]||'療癒活動')+(s.paused?' · 已暫停':''):g?({ball:'毛線球',light:'光影捕手',explore:'日常拾物'}[g.mode]||'桌面遊戲'):'自由陪伴';return {activity,time:s?clock(s.totalMs-s.elapsedMs):'',sound:w.soundOn?'環境音已開啟':'環境音未播放',stopping:!!(s||g||w.soundOn)};}
const api={tracks,gains,approach,clock,scene};if(typeof module==='object'&&module.exports)module.exports=api;else root.Cozy=api;
})(typeof globalThis!=='undefined'?globalThis:this);
