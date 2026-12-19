'use strict';
const crypto=require('node:crypto');
const wellness=require('./wellness');
const {profile}=require('./companions');
const petLabel=id=>({mori:'Mori',mochi:'Mochi',haru:'Haru'}[id]||'桌面夥伴');
const METRICS=['pet','bat','light','find','rest','seconds','breath','focus','relax'];
const day=(now=Date.now())=>{const d=new Date(now);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const count=x=>Number.isFinite(x)?Math.max(0,Math.min(1e9,Math.floor(x))):0;
const counts=x=>Object.fromEntries(METRICS.map(k=>[k,count(x?.[k])]));
function normalizeDiary(raw,daily,now=Date.now()){
 const days={};if(raw?.days&&typeof raw.days==='object')for(const k of Object.keys(raw.days).filter(k=>/^\d{4}-\d{2}-\d{2}$/.test(k)).sort().slice(-90))days[k]=counts(raw.days[k]);
 if(!raw?.version&&daily?.date===day(now))days[daily.date]=counts(daily.counts);
 return {version:1,days};
}
function recordDiary(d,key,n=1,now=Date.now()){if(!d||!METRICS.includes(key)||!Number.isFinite(n)||n<=0)return false;const k=day(now);d.days[k]??=counts();d.days[k][key]=count(d.days[k][key]+n);for(const x of Object.keys(d.days).sort().slice(0,-90))delete d.days[x];return true;}
function diaryView(d,now=Date.now()){const today=day(now);return Object.entries({...d.days,[today]:d.days[today]||counts()}).sort(([a],[b])=>b.localeCompare(a)).map(([date,c])=>({date,counts:counts(c),text:diaryText(c)}));}
function diaryText(c){const bits=[];if(c.seconds)bits.push(`一起度過約 ${Math.floor(c.seconds/60)} 分鐘的桌面陪伴`);if(c.pet)bits.push(`收到 ${c.pet} 次摸摸`);if(c.bat)bits.push(`推動 ${c.bat} 次毛線球`);if(c.light)bits.push(`找到 ${c.light} 顆星塵`);if(c.find)bits.push(`收集 ${c.find} 件自然小物`);if(c.rest)bits.push(`回到睡窩 ${c.rest} 次`);if(c.breath||c.focus||c.relax)bits.push(`完成 ${c.breath} 次呼吸、${c.focus} 次專注與 ${c.relax} 次休息`);return bits.length?'今天的我們，'+bits.join('，')+'。把這些小片刻留在這裡。':'今天尚無記錄。想休息或玩耍時，再來找我就好。';}
const enumProp=(values,description)=>({type:'STRING',enum:values,description});
const tool=(name,description,properties,required)=>({name,description,parameters:{type:'OBJECT',properties,required}});
const TOOLS=[tool('start_ritual','提議啟動既有一鍵療癒情境', {preset:enumProp(['rain','sea','night','focus'],'雨窗片刻、海邊放空、夜晚陪伴、森林專注')},['preset']),tool('start_timer','提議啟動自訂計時', {kind:enumProp(['breath','focus','rest'],'呼吸、專注、休息'),minutes:{type:'INTEGER',description:'呼吸1–10、專注5–120、休息1–30分鐘'}},['kind','minutes']),tool('play_sound','提議播放單一環境音（替換目前混音）',{track:enumProp(wellness.TRACKS,'雨、海浪、森林、壁爐'),volume:{type:'INTEGER',description:'音軌音量百分比 0–100'}},['track','volume']),tool('pet_action','提議指定目前選定的寵物動作',{action:enumProp(['happy','sit','sleep','stretch','auto'],'摸摸、坐下、睡覺、伸展、自由活動')},['action']),tool('start_game','提議開始桌面遊戲',{mode:enumProp(['light','explore','ball'],'光影捕手、日常拾物、毛線球')},['mode']),tool('stop_activity','提議停止指定活動',{target:enumProp(['wellness','game','sound'],'療癒及內建聲音、遊戲、聲音')},['target'])];
const KINDS={breath:'呼吸練習',focus:'專注計時',rest:'放空休息'}, TRACK_NAMES={rain:'窗外雨聲',ocean:'海邊浪潮',forest:'森林微風',fire:'壁爐暖光'}, ACTIONS={happy:'摸摸',sit:'坐下',sleep:'睡覺',stretch:'伸懶腰',auto:'自由活動'}, GAMES={light:'光影捕手',explore:'日常拾物',ball:'毛線球'}, STOPS={wellness:'療癒活動與環境音',game:'桌面遊戲',sound:'環境音'};
const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
function proposal(name,args){if(!args||typeof args!=='object'||Array.isArray(args))return null;let label,action;const a=args;
 switch(name){case 'start_ritual':if(!Object.hasOwn(wellness.PRESETS,a.preset))return null;label=wellness.PRESETS[a.preset].name+' · '+wellness.PRESETS[a.preset].minutes+' 分鐘';action={type:'wellnessStart',preset:a.preset};break;
 case 'start_timer':{const range={breath:[1,10],focus:[5,120],rest:[1,30]};if(!Object.hasOwn(range,a.kind)||!integer(a.minutes,...range[a.kind]))return null;label=KINDS[a.kind]+' · '+a.minutes+' 分鐘';action={type:'wellnessStart',kind:a.kind,minutes:a.minutes};break;}
 case 'play_sound':if(!wellness.TRACKS.includes(a.track)||!integer(a.volume,1,100))return null;label='播放'+TRACK_NAMES[a.track]+' · '+a.volume+'%（替換混音）';action={type:'agentSound',mix:Object.fromEntries(wellness.TRACKS.map(k=>[k,k===a.track?a.volume:0]))};break;
 case 'pet_action':if(!Object.hasOwn(ACTIONS,a.action))return null;label='讓選定夥伴'+ACTIONS[a.action];action={type:'action',action:a.action};break;
 case 'start_game':if(!Object.hasOwn(GAMES,a.mode))return null;label='開始'+GAMES[a.mode];action={type:'startGame',mode:a.mode};break;
 case 'stop_activity':if(!Object.hasOwn(STOPS,a.target))return null;label='停止'+STOPS[a.target];action={type:'agentStop',target:a.target};break;
 default:return null;}
 return {name,label,action};
}
const SYSTEM='你是 FLOATAIL 的桌面寵物 Mori，使用繁體中文，溫柔簡短且不說教。你不是醫療、心理治療或真人。對一般聊天自然回應。僅在使用者提出或明顯需要休息、專注、音樂或玩耍時，推薦最多一項提供的工具。工具呼叫只是提案，尚未執行，必須由使用者在介面確認。不可聲稱已完成、不可要求金鑰或其他私人資料、不可執行外部指令。不要假裝看得到螢幕或知道使用者心情。若涉及自傷或緊急危險，優先建議聯絡可信任的人與當地緊急服務，不推薦遊戲取代求助。';
function crisis(text){return /自殺|想死|不想活|結束生命|傷害自己|suicid|kill myself|self.harm/i.test(text);}
function local(text){let p=null;const t=text.toLowerCase();if(crisis(t))return {text:'你提到的情況值得認真對待。若你可能立即傷害自己，請聯絡當地緊急服務，或請信任的人陪在身邊。若在台灣，可撥 119 或 1925 尋求協助。Mori 不能取代真人支持。',proposal:null};
 if(/停止|關掉|不要.*(聲音|音樂|遊戲|計時)/.test(t)){p=proposal('stop_activity',{target:/遊戲|玩/.test(t)?'game':/聲音|音樂|雨聲/.test(t)?'sound':'wellness'});}
 else if(/毛線球|推球/.test(t))p=proposal('start_game',{mode:'ball'});
 else if(/追光|光影/.test(t))p=proposal('start_game',{mode:'light'});
 else if(/拾物|尋寶/.test(t))p=proposal('start_game',{mode:'explore'});
 else if(/摸摸|撫摸/.test(t))p=proposal('pet_action',{action:'happy'});
 else if(/睡窩|讓.*睡覺/.test(t))p=proposal('pet_action',{action:'sleep'});
 else if(/讓.*坐下/.test(t))p=proposal('pet_action',{action:'sit'});
 else if(/專注|讀書|番茄/.test(t)){const m=t.match(/(\d+)\s*分/);p=m?proposal('start_timer',{kind:'focus',minutes:Number(m[1])}):proposal('start_ritual',{preset:'focus'});}
 else if(/呼吸|焦慮|煩|壓力/.test(t)){const m=t.match(/(\d+)\s*分/);p=m?proposal('start_timer',{kind:'breath',minutes:Number(m[1])}):proposal('start_ritual',{preset:'rain'});}
 else if(/雨聲|海浪|森林音|壁爐/.test(t))p=proposal('play_sound',{track:/海浪/.test(t)?'ocean':/森林/.test(t)?'forest':/壁爐/.test(t)?'fire':'rain',volume:50});
 else if(/累|休息|放空/.test(t)){const m=t.match(/(\d+)\s*分/);p=m?proposal('start_timer',{kind:'rest',minutes:Number(m[1])}):proposal('start_ritual',{preset:'sea'});}
 else if(/玩|無聊/.test(t))p=proposal('start_game',{mode:'light'});
 return {text:p?'要不要試試「'+p.label+'」？你可以先確認再開始，也可以取消。':'我在這裡。你可以告訴我想休息、專注、聽雨聲，或陪我玩一下。這是本機規則模式，不是生成式 AI。',proposal:p};}
function parseResponse(raw){const c=raw?.candidates?.[0];if(!c||!['STOP','MAX_TOKENS'].includes(c.finishReason||'STOP'))throw Error('模型未提供可使用的回覆。');const parts=c.content?.parts||[];const calls=parts.filter(p=>p.functionCall);if(calls.length>1)throw Error('模型提出多項操作，請一次只要求一項。');const text=parts.filter(p=>typeof p.text==='string'&&!p.thought).map(p=>p.text).join('\n').slice(0,2500);const p=calls.length?proposal(calls[0].functionCall.name,calls[0].functionCall.args):null;if(calls.length&&!p)throw Error('模型提出的操作不符合安全範圍，未執行。');if(!text&&!p)throw Error('模型回覆為空。');return {text:text||'我建議試試這個活動，確認後才會開始。',proposal:p};}
const ROOT='https://generativelanguage.googleapis.com/v1beta/';
function systemFor(id){return SYSTEM.replace('桌面寵物 Mori','桌面寵物 '+petLabel(id))+' 角色專屬設定：'+profile(id).personality+' 只代表目前選擇的角色，不聲稱控制其他角色。';}
function modelID(s){return typeof s==='string'&&/^gemini-[a-zA-Z0-9._-]{1,100}$/.test(s)?s:null;}
async function request(key,route,body,fetcher=globalThis.fetch){const response=await fetcher(ROOT+route,{method:body?'POST':'GET',headers:{'x-goog-api-key':key,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),redirect:'error',signal:AbortSignal.timeout(25000)});if(!response.ok){const s=response.status;const msg=s===401||s===403?'API Key 無效、權限不足或地區限制。':s===429?'API 額度或速率限制，請稍後再試。':s===404?'模型不存在或目前帳戶無法使用，請重新讀取模型。':s===400?'模型或工具呼叫格式不相容，請選擇其他正式文字模型。':'Gemini API 請求失敗。';throw Error(`${msg}（HTTP ${s}）`);}return response.json();}
// Dynamic list: do not hardcode a version. Stable Flash first, newer families first.
function modelRank(s){const v=s.match(/^gemini-(\d+)(?:\.(\d+))?/);return [Number(/preview|experimental|(?:^|-)exp(?:-|$)/i.test(s)),Number(!/flash/i.test(s)),-(Number(v?.[1]||0)*100+Number(v?.[2]||0)),Number(/lite/i.test(s)),s];}
function compareModels(a,b){const A=modelRank(a),B=modelRank(b);for(let i=0;i<4;i++)if(A[i]!==B[i])return A[i]-B[i];return a.localeCompare(b);}
async function listModels(key,fetcher){const names=new Set(),seen=new Set();let token='';for(let i=0;i<30;i++){const r=await request(key,'models?pageSize=100'+(token?'&pageToken='+encodeURIComponent(token):''),null,fetcher);for(const m of r.models||[]){const s=m.name?.replace(/^models\//,'');if(m.supportedGenerationMethods?.includes('generateContent')&&modelID(s)&&!/embedding|image|tts|audio|live|robotics|computer-use/i.test(s))names.add(s);}token=typeof r.nextPageToken==='string'?r.nextPageToken:'';if(!token)return [...names].sort(compareModels);if(seen.has(token))throw Error('模型清單分頁異常，請重試。');seen.add(token);}throw Error('模型清單超過分頁上限，請重試。');}
async function cloud(key,model,history,text,fetcher,id='mori'){if(!modelID(model))throw Error('請先選擇模型。');const recent=history.slice(-8);while(recent.length&&recent[0].role!=='user')recent.shift();const contents=[...recent.map(h=>({role:h.role==='user'?'user':'model',parts:[{text:h.text.slice(0,2500)}]})),{role:'user',parts:[{text}]}];const raw=await request(key,`models/${model}:generateContent`,{systemInstruction:{parts:[{text:systemFor(id)}]},contents,tools:[{functionDeclarations:TOOLS}],toolConfig:{functionCallingConfig:{mode:'AUTO'}},generationConfig:{maxOutputTokens:2048,temperature:.5}},fetcher);return parseResponse(raw);}
// Real authenticated generation with a synthetic prompt, never execute the returned tool.
async function testConnection(key,model,fetcher){if(typeof key!=='string'||key.length<10||key.length>256||/\s/.test(key)||!modelID(model))throw Error('請輸入有效 API Key 與模型。');const raw=await request(key,`models/${model}:generateContent`,{contents:[{role:'user',parts:[{text:'連線測試：請用 play_sound 提出播放 rain、volume 50 的工具提案。只測試，不執行。'}]}],tools:[{functionDeclarations:TOOLS}],toolConfig:{functionCallingConfig:{mode:'ANY',allowedFunctionNames:['play_sound']}},generationConfig:{maxOutputTokens:1024}},fetcher);const result=parseResponse(raw);if(result.proposal?.name!=='play_sound'||result.proposal.action.mix.rain!==50)throw Error('模型回覆成功，但工具呼叫測試未通過。請選擇支援 Function Calling 的模型。');return {model,generated:true,tools:true};}
async function cloudDiary(key,model,entry,fetcher){if(!modelID(model))throw Error('請先選擇模型。');const raw=await request(key,`models/${model}:generateContent`,{systemInstruction:{parts:[{text:'根據提供的真實活動計數，以桌面寵物 Mori 的視角撰寫繁體中文 80 字內的溫柔日誌。不得新增不存在的事件、情緒、時間、位置或推測使用者心理。0 次的活動可略過。只輸出日誌文字。'}]},contents:[{role:'user',parts:[{text:JSON.stringify({date:entry.date,counts:entry.counts})}]}],generationConfig:{maxOutputTokens:512,temperature:.4}},fetcher);const p=parseResponse(raw);if(p.proposal)throw Error('日誌不能呼叫工具。');return p.text;}
class Agent {
 constructor(){this.key='';this.model='';this.history=[];this.mode=null;this.role=null;this.pending=null;this.busy=false;}
 status(){return {configured:!!this.key&&!!this.model,model:this.model,busy:this.busy};}
 clear(){if(this.busy)throw Error('請等候目前請求完成。');this.history=[];this.mode=null;this.role=null;this.pending=null;}
 disconnect(){this.clear();this.key='';this.model='';}
 configure(key,model){if(this.busy)throw Error('請等候目前請求完成。');if(typeof key!=='string'||key.length<10||key.length>256||/\s/.test(key)||!modelID(model))throw Error('請輸入有效 API Key 與模型。');this.clear();this.key=key;this.model=model;return this.status();}
 async chat(text,mode,id,fetcher){if(this.busy)throw Error('已有請求處理中。');if(typeof text!=='string'||!text.trim()||text.length>1200)throw Error('請輸入 1–1200 字。');if(!['local','cloud'].includes(mode))throw Error('模式無效。');if(mode==='cloud'&&!this.status().configured)throw Error('請先設定 Gemini API。');if(this.mode!==mode||this.role!==id){this.history=[];this.mode=mode;this.role=id;}this.pending=null;this.busy=true;try{const urgent=crisis(text);let r=urgent||mode==='local'?local(text):await cloud(this.key,this.model,this.history,text,fetcher,id);if(!urgent&&mode==='local'&&id!=='mori'){r={...r,text:(id==='mochi'?'唔，慢慢來。':id==='haru'?'嘿，一起試試吧！':'')+r.text};}if(r.proposal){this.pending={...r.proposal,id,token:crypto.randomUUID(),expires:Date.now()+120000};}if(!urgent)this.history.push({role:'user',text},{role:'model',text:r.text+(r.proposal?'（提案：'+r.proposal.label+'；尚未執行）':'')});this.history=this.history.slice(-10);return {text:r.text,source:urgent?'安全提示（本機）':mode==='cloud'?'Gemini · '+this.model:'本機規則',proposal:this.pending?{token:this.pending.token,label:this.pending.label,name:this.pending.name,id}:null};}finally{this.busy=false;}}
 take(token){const p=this.pending;if(!p||p.token!==token||p.expires<Date.now())return null;this.pending=null;return p;}
 cancel(token){if(this.pending?.token===token){this.pending=null;return true;}return false;}
 outcome(text){const last=this.history.at(-1);if(last?.role==='model')last.text=(last.text+'\n操作結果：'+text).slice(0,2500);}
}
module.exports={Agent,proposal,parseResponse,local,cloud,listModels,testConnection,systemFor,cloudDiary,modelID,normalizeDiary,recordDiary,diaryView,diaryText,TOOLS};
