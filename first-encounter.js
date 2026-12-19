'use strict';
// Shared lesson rules. Only the main process records earned practice.
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FirstEncounter=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 const steps=[
  {id:'companions',page:'companions',target:'#pet-list',role:'mori',title:'認識你的夥伴',voice:'很高興遇見你！',event:'companion',success:'你的桌面有了一位新朋友。',next:'學習摸摸夥伴'},
  {id:'pet',page:'companions',target:'#pet-list',role:'mori',title:'第一次摸摸',voice:'嘿，摸摸我吧！',event:'pet',success:'好舒服！你已經會和夥伴互動了。',next:'學習移動夥伴'},
  {id:'drag',page:'settings',target:'#smart',role:'haru',title:'帶我去散步',voice:'想換個角落嗎？',event:'drag',success:'太棒了！你可以自由移動桌面夥伴。',next:'一起玩毛線球'},
  {id:'ball',page:'toys',target:'#ball-start',role:'haru',title:'一起玩毛線球',voice:'我們來玩球吧！',event:'ballDrag',success:'你學會了拖曳與拋出毛線球。',next:'布置休息角落'},
  {id:'bed',page:'toys',target:'#mat-start',role:'mochi',title:'布置休息角落',voice:'想要一個軟綿綿的角落。',event:'bed',success:'睡窩已放好，夥伴累了就能回去休息。',next:'聽聽大自然'},
  {id:'sound',page:'sound',target:'#sound-toggle',role:'mochi',title:'聽聽大自然',voice:'一起聽點舒服的聲音吧。',event:'sound',success:'你已經知道在哪裡開啟或停止環境音。',next:'和夥伴說說話'},
  {id:'agent',page:'agent',target:'#agent-form',role:'mori',title:'和夥伴說說話',voice:'有什麼想對我說的嗎？',event:'localChat',success:'你已經會使用本機對話，並由自己決定是否執行建議。',next:'完成新手旅程'}
 ];
 const required=steps.filter(s=>s.event).map(s=>s.id);
 const oldToNew=[0,0,1,2,3,4,5,5,5,6,6,6,6,6];
 function normalize(raw){
  const valid=['new','running','paused','skipped','finished'],status=valid.includes(raw?.status)?raw.status:'new';
  const old=raw?.version!==2;
  let index=Number.isInteger(raw?.index)?Math.max(0,raw.index):0;
  index=old?oldToNew[Math.min(13,index)]:Math.min(6,index);
  const done=required.filter(id=>Array.isArray(raw?.done)&&raw.done.includes(id));
  // V0.8.1/2 did not count companion selection separately. A real previous pet/drag/bed/ball interaction proves a companion existed.
  if(old&&!done.includes('companions')&&done.some(x=>['pet','drag','ball','bed'].includes(x)))done.unshift('companions');
  if(old&&status==='running'){const unfinished=required.findIndex((id,i)=>i<index&&!done.includes(id));if(unfinished>=0)index=unfinished;}
  return {version:2,status,index,done:required.filter(id=>done.includes(id)),earned:raw?.earned===true};
 }
 function command(t,cmd){
  switch(cmd){
   case 'start':t.status='running';t.index=0;t.done=[];return true;
   case 'pause':if(t.status!=='running')return false;t.status='paused';return true;
   case 'resume':if(t.status!=='paused')return false;t.status='running';return true;
   case 'skip':if(!['new','running','paused'].includes(t.status))return false;t.status='skipped';return true;
   case 'next':if(t.status!=='running'||!t.done.includes(steps[t.index].id)||t.index>=6)return false;t.index++;return true;
   case 'back':if(t.status!=='running'||t.index===0)return false;t.index--;return true;
   case 'skipStep':if(t.status!=='running')return false;if(t.index===6){t.status='finished';return true;}t.index++;return true;
   case 'finish':if(t.status!=='running'||t.index!==6||!t.done.includes('agent'))return false;t.status='finished';if(required.every(id=>t.done.includes(id)))t.earned=true;return true;
   default:return false;
  }
 }
 function record(t,event){if(t?.status!=='running')return false;const s=steps[t.index];if(s.event!==event||t.done.includes(s.id))return false;t.done.push(s.id);return true;}
 function desktopAllowed(t,c){if(t?.status!=='running'||t.done.includes(steps[t.index].id)||!c.visible||c.passive)return false;return ['pet','drag'].includes(steps[t.index].id)||(steps[t.index].id==='ball'&&c.ball);}
 // Each presentation state has exactly one immediate action. State changes—not a manual sub-step counter—move the focus.
 function plan(t,c={}){
  if(!t||t.status!=='running')return null;
  const s=steps[t.index];
  const p=(phase,page,target,action,feedback='',extra={})=>({phase,page,target,action,feedback,...extra});
  if(t.done.includes(s.id))return p('success',s.page,null,s.success,'已完成',{success:true,button:s.next});
  if(s.id==='companions'||(['pet','drag','ball','bed'].includes(s.id)&&!c.visible)){
   if(!c.visible)return p('summon','companions','join','按亮起的「加入桌面」或「顯示」，召喚一位夥伴。','等待夥伴出現');
   return p('choose','companions','choose','按一位角色的「選擇這位夥伴」。','等待選擇');
  }
  if(s.id==='pet'||s.id==='drag'||s.id==='ball'){
   if(c.passive)return p('restore',s.id==='ball'?'toys':'settings','#pass-banner button','按「恢復互動」，解除滑鼠穿透。','等待恢復互動');
  }
  if(s.id==='pet')return p('desktop-pet','companions',null,'按「到桌面摸摸」，再用滑鼠左鍵點擊夥伴一次。','等待摸摸',{desktop:true,button:'到桌面摸摸'});
  if(s.id==='drag')return p('desktop-drag','companions',null,'按「到桌面拖曳」，再按住夥伴拖到新位置並放開。','等待移動',{desktop:true,button:'到桌面拖曳'});
  if(s.id==='ball'){
   if(c.ball)return p('desktop-ball','toys',null,'按「到桌面玩球」，再拖動毛線球並放開。','等待拖曳毛線球',{desktop:true,button:'到桌面玩球'});
   if(c.session)return p('stop-session','wellness','#well-stop','先按「結束活動」停止目前的計時，再玩球。','等待計時結束');
   if(!c.movable)return c.settingVisible?p('speed','settings','#speed','將夥伴的移動速度調到大於 0%。','等待調整速度'):p('speed-pet','settings','#setting-pet','先選擇一位可見的夥伴。','等待選擇夥伴');
   if(!c.toyReady)return p('select-ball','toys','#toy-pet','選擇一位可見且能移動的夥伴。','等待選擇夥伴');
   return p('place-ball','toys','#ball-start','按「放到桌面」，拿出毛線球。','等待毛線球出現');
  }
  if(s.id==='bed'){
   if(!c.toyVisible)return p('select-bed','toys','#toy-pet','選擇一位可見的夥伴。','等待選擇夥伴');
   return p('place-bed','toys','#mat-start','按「放置選定睡窩」。','等待睡窩放置');
  }
  if(s.id==='sound')return p('sound','sound','#sound-toggle',c.soundOn?'按「停止播放」，試試聲音控制。':'按「開始播放」，聽聽環境音。','等待播放或停止');
  if(s.id==='agent'){
   if(c.agentBusy)return p('agent-wait','agent',null,'稍等，夥伴正在處理你的訊息。','處理中');
   if(c.pending)return p('agent-decision','agent','proposal','按「確認執行」或「取消」，由你決定。','等待你的決定');
   if(c.cloud)return p('agent-mode','agent','#agent-mode','在模式選單選擇「本機規則（免 API）」。','等待切換模式');
   if(c.hasText)return p('agent-send','agent','#agent-send','按「送出訊息」。','等待送出');
   return p('agent-input','agent','#agent-input','在亮起的輸入框輸入「想聽雨聲」。','等待輸入');
  }
  return null;
 }
 const contextual={
  game:{page:'play',target:'#chase-start',title:'追逐光點',action:'按開始追光，讓夥伴追逐滑鼠附近的光點。',role:'haru'},
  explore:{page:'play',target:'#collect-now',title:'日常拾物',action:'發現小物後，按「收下物件」即可收藏。',role:'haru'},
  journey:{page:'journey',target:'.journey-filter',title:'日常旅程',action:'點選任務分類，看看目前的任務與獎勵。',role:'mori'},
  skin:{page:'toys',target:'skin',title:'換個新造型',action:'按已解鎖造型的「使用造型」，更換玩具外觀。',role:'mochi'},
  mix:{page:'sound',target:'#mix-rain',title:'混合環境音',action:'拖動雨聲滑桿調整音量，其他聲音也能獨立調整。',role:'mochi'},
  wellness:{page:'wellness',target:'.ritual-grid button',title:'休息一下',action:'挑選一個情境開始計時，也可以稍後再使用。',role:'mochi'},
  diary:{page:'diary',target:'#diary-date',title:'回顧你的日常',action:'選擇日期，查看程式內的活動紀錄。',role:'mori'}
 };
 function geminiPlan(c={}){
  const p=(phase,target,action,button)=>({phase,target,action,button});
  if(c.geminiBusy)return p('gemini-wait',null,'正在處理設定，請等候結果。');
  if(c.verified)return p('gemini-ready','#agent-consent','若要使用雲端對話，請自行勾選傳送同意。','知道了');
  if(!c.keyEntered&&!c.configured)return p('gemini-key','#agent-key','貼上自己的 API Key。尚未取得可按「開啟 Google AI Studio」。');
  if(!c.modelsLoaded)return p('gemini-models','#agent-models','按「讀取可用模型」。');
  if(!c.modelChosen)return p('gemini-model','#agent-model-list','選擇模型，或按下方按鈕使用目前顯示的模型。','使用目前模型');
  return p('gemini-connect','#agent-connect','按「測試連線並啟用 Gemini」。需要時可先勾選加密記住金鑰。');
 }
 function cardSide(rect,height,viewportHeight){if(!rect||rect.bottom<=viewportHeight-height-24)return 'bottom';if(rect.top>=height+24)return 'top';return null;}
 return {steps,required,normalize,command,record,desktopAllowed,plan,contextual,geminiPlan,cardSide};
});
