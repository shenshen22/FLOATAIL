'use strict';
// Trusted local control window; playback only after explicit start or preset selection.
(()=>{
const ids=['rain','ocean','forest','fire'];const g=id=>document.getElementById(id);
const audio=Object.fromEntries(ids.map(k=>{const a=new Audio('soundscape/'+k+'.ogg');a.loop=true;a.preload='none';return [k,a];}));
let latest=null,wasPlaying=false,failed=new Set(),lastSignature='',audioSignature='';
function audioStatus(){if(!latest)return;const enabled=latest.soundOn,active=ids.filter(k=>Number(g('mix-'+k).value)>0);g('sound-toggle').textContent=enabled?'停止播放':'開始播放';g('audio-status').textContent=!enabled?'尚未播放':!active.length||Number(g('mix-master').value)===0?'播放模式已開啟，目前音量為零':failed.size?'部分聲音無法播放，請確認素材完整或重新開始。':ids.some(k=>audio[k]._pending)?'正在載入環境音…':'環境音播放中 · 可關閉控制中心';}
// Smooth volume changes while playing. Stop remains immediate (including the global shortcut).
let gainTimer=null,targetGains={};
function stopGain(){if(gainTimer!==null){clearInterval(gainTimer);gainTimer=null;}}
function gainStep(){let pending=false;for(const k of ids){const a=audio[k],target=targetGains[k]||0;if(!wasPlaying||a.paused){a.volume=0;continue;}a.volume=Cozy.approach(a.volume,target);if(Math.abs(a.volume-target)>1e-6)pending=true;}if(!pending)stopGain();}
function applyAudio(on,mix,master){const sig=JSON.stringify([on,mix,master]);if(sig===audioSignature){audioStatus();return;}audioSignature=sig;targetGains=Cozy.gains(mix,master);if(on&&!wasPlaying)failed.clear();wasPlaying=on;for(const k of ids){const a=audio[k];if(on&&mix[k]>0){if(a.paused&&!failed.has(k)&&!a._pending){a.volume=0;a._pending=true;a.play().then(()=>{if(!wasPlaying||Number(g('mix-'+k).value)===0)a.pause();else if(gainTimer===null)gainTimer=setInterval(gainStep,35);}).catch(()=>{if(wasPlaying)failed.add(k);}).finally(()=>{a._pending=false;audioStatus();});}}else{a.pause();a.volume=0;failed.delete(k);}}if(on){gainStep();if(gainTimer===null&&ids.some(k=>!audio[k].paused&&Math.abs(audio[k].volume-targetGains[k])>1e-6))gainTimer=setInterval(gainStep,35);}else stopGain();audioStatus();}
function values(){return Object.fromEntries(ids.map(k=>[k,Number(g('mix-'+k).value)]));}
function localMix(){for(const k of [...ids,'master'])g(k+'-out').textContent=g('mix-'+k).value+'%';if(latest)applyAudio(latest.soundOn,values(),Number(g('mix-master').value));}
for(const k of [...ids,'master']){const input=g('mix-'+k);input.oninput=localMix;input.onchange=()=>act({type:'soundMix',mix:values(),master:Number(g('mix-master').value)});}
g('sound-toggle').onclick=()=>act({type:'soundPlay',value:!latest?.soundOn});g('mix-reset').onclick=()=>act({type:'soundMix',mix:{rain:55,ocean:0,forest:0,fire:0},master:45});
g('music-form').onsubmit=async e=>{e.preventDefault();const url=g('music-url').value.trim(),title=g('music-title').value.trim();if(!url||!title)return;await act({type:'musicAdd',title,url});if(latest?.prefs.links.some(l=>l.title===title)){g('music-title').value='';g('music-url').value='';}};
function args(){return {...groupArgs(g('well-pet').value),companion:g('well-companion').checked};}
async function begin(a){await act(a);if(latest?.session)g('well-status').scrollIntoView({block:'center',behavior:'auto'});}
for(const b of document.querySelectorAll('[data-ritual]'))b.onclick=()=>begin({type:'wellnessStart',preset:b.dataset.ritual,...args()});
g('well-kind').onchange=()=>{const r={breath:[1,10,3],focus:[5,120,25],rest:[1,30,5]}[g('well-kind').value];Object.assign(g('well-minutes'),{min:r[0],max:r[1],value:r[2]});};
g('well-start').onclick=()=>{if(!g('well-minutes').reportValidity())return;begin({type:'wellnessStart',kind:g('well-kind').value,minutes:Number(g('well-minutes').value),...args()});};g('well-pause').onclick=()=>act({type:'wellnessPause'});g('well-stop').onclick=()=>act({type:'wellnessStop'});g('well-stop-all').onclick=async()=>{await act({type:'wellnessStop'});await act({type:'soundPlay',value:false});};
window.renderWellness=(data,page)=>{if(!data.wellness)return;latest=data.wellness;const {prefs,session,soundOn}=latest;
 for(const k of [...ids,'master']){const input=g('mix-'+k);if(document.activeElement!==input)input.value=k==='master'?prefs.master:prefs.mix[k];g(k+'-out').textContent=input.value+'%';}
 applyAudio(soundOn,values(),Number(g('mix-master').value));
 if(page==='sound'){const sig=JSON.stringify(prefs.links);if(lastSignature!==sig){lastSignature=sig;g('music-list').replaceChildren(...(prefs.links.length?prefs.links.map((x,i)=>{const row=el('div',undefined,'list-row');row.append(el('b',x.title,'link-name'));const open=el('button','開啟音樂');open.onclick=()=>act({type:'musicOpen',url:x.url});const remove=el('button','移除');remove.onclick=()=>act({type:'musicRemove',index:i});row.append(open,remove);return row;}):[el('p','尚未收藏音樂。','muted')]));}}
 if(page!=='wellness')return;
 const opts=groupOptions(data,true);fillSelect(g('well-pet'),opts,g('well-pet').value||(opts.some(c=>c.id==='all')?'all':'mori'));g('well-pet').disabled=!opts.length||!!session;g('well-companion').disabled=!opts.length||!!session;
 const names={breath:'呼吸練習',focus:'專注計時',rest:'放空休息'};for(const b of document.querySelectorAll('[data-ritual]'))b.disabled=!!session;for(const k of ['well-start','well-kind','well-minutes'])g(k).disabled=!!session;g('well-pause').disabled=g('well-stop').disabled=!session;g('well-pause').textContent=session?.paused?'繼續':'暫停';g('well-status').textContent=session?names[session.kind]+(session.paused?' · 已暫停':' · 進行中'):'尚未開始活動';const secs=session?Math.max(0,Math.ceil((session.totalMs-session.elapsedMs)/1000)):0;g('well-clock').textContent=String(Math.floor(secs/60)).padStart(2,'0')+':'+String(secs%60).padStart(2,'0');g('well-progress').value=session?session.elapsedMs/session.totalMs*100:0;
 let phase='今天也可以慢慢來。',scale=.75;if(session){if(session.paused)phase='已暫停，準備好再繼續。';else if(session.kind==='breath'){const t=session.elapsedMs/1000%10;phase=t<4?'慢慢吸氣':'緩緩吐氣';scale=.75+.4*(t<4?t/4:1-(t-4)/6);}else phase=session.kind==='focus'?'專注於眼前的一件事。':'放鬆肩膀，讓自己休息一下。';}g('well-phase').textContent=phase;g('breath-orb').firstElementChild.style.transform='scale('+scale+')';for(const k of ['breath','focus','rest','minutes'])g('stat-'+k).textContent=prefs.stats[k];
};if(data)window.renderWellness(data,page);
})();
