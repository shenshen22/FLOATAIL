'use strict';
(()=>{
 const g=id=>document.getElementById(id),q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],F=FirstEncounter,layer=g('tutorial-layer'),spot=g('tutorial-spot'),card=g('tutorial-card');
 const names={mori:'Mori · 貓咪',haru:'Haru · 柴犬',mochi:'Mochi · 垂耳兔'};
 let current=null,lastStatus='',lesson=null,working=false,queued=false,move=false,previousKey='',previousTarget=null,gemini=false,finishedCard=false,inDraw=false,pendingDraw=false,tipId='',timer=null,idleHint=false,agentInputReady=false,manualPage=false;
 const set=(id,v)=>{const n=g(id);if(n.textContent!==v)n.textContent=v;};
 const validVisible=()=>data?.pets?.filter(p=>p.visible)||[];
 const speed=id=>Number(data?.settings?.pets?.[id]?.speed??50);
 function selectedVisible(value){const pets=validVisible();return value==='all'?pets:pets.filter(p=>String(value||'').split(',').includes(p.id));}
 function context(){
   const pets=validVisible(),selectedPets=selectedVisible(g('toy-pet').value),agentState=window.agentGuideState?.()||{};
   return {visible:pets.length>0,passive:!!data?.passive,ball:!!data?.toys?.ball,session:!!data?.wellness?.session,
    movable:pets.some(p=>speed(p.id)>0),settingVisible:pets.some(p=>p.id===g('setting-pet').value),
    toyReady:selectedPets.some(p=>speed(p.id)>0),toyVisible:selectedPets.length>0,soundOn:!!data?.wellness?.soundOn,
    cloud:g('agent-mode').value==='cloud',hasText:!!g('agent-input').value.trim()&&(agentInputReady||/想聽雨聲|想听雨声/.test(g('agent-input').value)),
    agentBusy:g('agent-chat').getAttribute('aria-busy')==='true',pending:!!data?.tutorialAwaitingProposal&&!!q('#agent-chat .agent-proposal:not([data-result])'),
    ...agentState,geminiBusy:agentState.busy};
 }
 function chooseButtons(on){
   for(const b of all('[data-lesson-choose]'))if(!on||!validVisible().some(p=>p.id===b.dataset.lessonChoose))b.remove();
   if(!on||page!=='companions')return;
   for(const p of validVisible()){
     const base=all('#pet-list [data-pet-action="happy"]').find(b=>b.dataset.id===p.id);
     const row=base?.parentElement;if(!row||row.querySelector('[data-lesson-choose]'))continue;
     const b=document.createElement('button');b.type='button';b.className='primary lesson-select';b.textContent='選擇這位夥伴';b.dataset.lessonChoose=p.id;
     b.onclick=()=>run('choose',{id:p.id});row.prepend(b);
   }
 }
 function targetFor(l){
   if(!l?.target||page!==l.page)return null;
   if(l.target==='join')return q('#pet-list [data-activate][data-value="true"]:not(:disabled)')||all('#pet-list [data-pet-action="visibility"]').find(b=>b.textContent==='顯示')||q('#pet-list');
   if(l.target==='choose')return q('#pet-list [data-lesson-choose]');
   if(l.target==='proposal')return q('#agent-chat .agent-proposal:not([data-result]) .actions');
   if(l.target==='skin')return q('[data-theme]:not(:disabled)');
   return q(l.target);
 }
 function queuePosition(relocate=false){if(relocate===true)move=true;if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;position();});}
 function position(){
   if(layer.hidden||!lesson)return;
   const target=targetFor(lesson);
   document.documentElement.style.setProperty('--lesson-space',(card.offsetHeight+42)+'px');
   if(target!==previousTarget){previousTarget=target;move=true;}
   if(target&&move){
    // Do not move focus or interfere with text input. Relocate only on a new instruction.
    target.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});
    const r=target.getBoundingClientRect(),safe=innerHeight-card.offsetHeight-36;
    if(r.top<12||r.bottom>safe)window.scrollBy({top:r.top-12,behavior:'instant'});
   }
   move=false;
   const r=target?.getBoundingClientRect(),left=r?Math.max(4,r.left-6):0,top=r?Math.max(4,r.top-6):0,right=r?Math.min(innerWidth-4,r.right+6):0,bottom=r?Math.min(innerHeight-4,r.bottom+6):0;
   const visible=!!r&&right>left&&bottom>top;
   spot.hidden=!visible;
   if(visible){Object.assign(spot.style,{left:left+'px',top:top+'px',width:(right-left)+'px',height:(bottom-top)+'px'});}
   card.classList.toggle('at-top',F.cardSide(visible?{top,bottom}:null,card.offsetHeight,innerHeight)==='top');
 }
 function footer(button,skip,allSkip,pause){
   const b=g('tutorial-next');b.hidden=!button;b.disabled=working;set('tutorial-next',button||'');
   g('tutorial-step-skip').hidden=!skip;g('tutorial-step-skip').disabled=working;
   g('tutorial-skip').hidden=!allSkip;g('tutorial-skip').disabled=working;
   g('tutorial-pause').hidden=!pause;g('tutorial-pause').disabled=working;
 }
 function display(l,s,progress,voice,label='現在請你'){
   lesson=l;layer.hidden=false;document.documentElement.classList.add('lesson-active');
   set('tutorial-progress',progress);g('tutorial-bar').hidden=gemini||current?.status!=='running';g('tutorial-bar').value=current?.status==='running'?current.index+1:0;
   set('tutorial-role',names[s.role]);const src='assets/'+s.role+'/happy.png';if(g('tutorial-portrait').getAttribute('src')!==src)g('tutorial-portrait').src=src;g('tutorial-portrait').alt='';
   set('tutorial-title',l.success?s.title+'！':s.title);set('tutorial-voice',voice||'');g('tutorial-voice').hidden=!voice;
   set('tutorial-label',l.success?'已完成':label);set('tutorial-text',l.action);set('tutorial-feedback',l.success?'✓ 已完成':(l.feedback||''));
   card.classList.toggle('success',!!l.success);g('tutorial-feedback').hidden=!(l.success||l.feedback);
   queuePosition();
 }
 function silent(){lesson=null;layer.hidden=true;document.documentElement.classList.remove('lesson-active');previousKey='';previousTarget=null;clearTimeout(timer);chooseButtons(false);}
 function refreshSoon(){if(pendingDraw)return;pendingDraw=true;queueMicrotask(()=>{pendingDraw=false;if(data?.world?.tutorial)draw(data.world.tutorial);});}
 function draw(t){
   if(inDraw){refreshSoon();return;}inDraw=true;if(lastStatus==='running'&&t.status==='finished')finishedCard=true;lastStatus=t.status;current=t;
   try{
    const isRunning=t.status==='running',fresh=t.status==='new';g('lesson-resume').hidden=t.status!=='paused';
    set('tutorial-replay',t.status==='paused'?'繼續新手旅程':isRunning?'返回新手旅程':'新手旅程 / 重新體驗');
    if(isRunning||fresh){gemini=false;finishedCard=false;hideTip();}
    if(finishedCard&&t.status==='finished'){hideTip();chooseButtons(false);const complete=F.required.every(id=>t.done.includes(id));display({phase:'finished',page:null,action:complete?'已獲得「初次相遇 · 旅程啟程」紀念徽章。':'你可以自由使用所有功能，日後也能再體驗略過的練習。',success:true},{role:'mori',title:'旅程完成'},'初次相遇','接下來，就一起度過每個日常吧。');footer('開始自由陪伴',false,false,false);return;}
    if(!isRunning&&!fresh&&!gemini){silent();contextual();return;}
    if(fresh){
     hideTip();chooseButtons(false);display({phase:'welcome',page:null,action:'用幾個簡單的小任務，認識你的桌面夥伴。',feedback:''},{role:'mori',title:'歡迎來到浮日'},'初次相遇','很高興遇見你！','一起開始');footer('開始旅程',false,true,false);set('tutorial-skip','跳過全部');return;
    }
    if(gemini&&!isRunning){
     if(page!=='agent'){gemini=false;silent();return;}
     const ctx=context(),l={...F.geminiPlan(ctx),page:'agent',feedback:ctx.failed?'設定未成功，請查看 Gemini 連線狀態後再試。':''};
     if(l.phase==='gemini-ready'&&g('agent-mode').value!=='cloud'){l.target='#agent-mode';l.action='可以切換至 Gemini 模式，再自行勾選傳送同意。';}
     const key='gemini:'+l.phase;if(key!==previousKey){previousKey=key;move=true;if(l.target&&l.target!=='#agent-consent'&&l.target!=='#agent-mode')g('agent-config').open=true;}
     display(l,{role:'mochi',title:'Gemini 設定引導'},'選用功能','照自己的步調設定就好。');footer(l.button,false,true,false);set('tutorial-skip','關閉引導');return;
    }
    const s=F.steps[t.index];let l=F.plan(t,context());if(page===l.page)manualPage=false;
    // On a page change caused by the user, keep the current task and offer its explicit destination.
    if(manualPage&&page!==l.page&&!l.success){
      const dest=l.page; l={...l,phase:'return-'+l.phase,page, target:null,action:'請返回教學所需的頁面，繼續目前任務。',feedback:'',button:({'companions':'前往我的夥伴','toys':'前往玩具箱','settings':'前往設定','wellness':'前往療癒時光','sound':'前往聲音空間','agent':'前往智慧陪伴'})[dest],destination:dest};
    }
    const key=t.index+':'+l.phase;
    if(key!==previousKey){
      previousKey=key;previousTarget=null;move=true;idleHint=false;clearTimeout(timer);
      if(!l.success&&!l.desktop&&!l.destination){timer=setTimeout(()=>{idleHint=true;refreshSoon();},15000);}
      if(!manualPage&&!l.success&&page!==l.page){show(l.page);refreshSoon();return;}
    }
    if(!manualPage&&!l.success&&page!==l.page){show(l.page);refreshSoon();return;}
    chooseButtons(l.phase==='choose');
    if(l.success&&t.index===6)l={...l,action:l.action+(F.required.every(id=>t.done.includes(id))?' 完成旅程即可獲得紀念徽章。':' 部分任務已略過，可日後重新體驗。')};
    if(l.desktop)l={...l,feedback:data.shortcutStatus?.['Control+Alt+M']?'完成後會回到教學；Ctrl + Alt + M 可手動返回。':'完成後會回到教學；可點右下角系統匣圖示返回。'};
    if(idleHint&&!l.success&&!l.desktop&&!l.destination&&!l.feedback.includes('處理中')){
      const help={summon:'看不到夥伴？可用「顯示」找回已加入的角色。',choose:'選一位已在桌面的夥伴即可。', 'agent-input':'也可以使用對話區的「聽雨聲」快捷句。','agent-decision':'不想播放雨聲？選擇取消也能完成。','place-ball':'若球未出現，請確認夥伴的移動速度不是 0%。','place-bed':'已有睡窩，也可以按放置選定睡窩確認。'};
      l={...l,feedback:help[l.phase]||'可以暫停，稍後再繼續。'};
    }
    display(l,s,'新手旅程 '+(t.index+1)+' / '+F.steps.length,l.success?'做得好！':s.voice);
    footer(l.button,!l.success,true,true);set('tutorial-skip','跳過全部');
   }finally{inDraw=false;}
 }
 async function run(command,extra={}){
    if(working)return;working=true;manualPage=false;agentInputReady=false;hideTip();refreshSoon();
    try{await act({type:'tutorial',command,...extra});}finally{working=false;refreshSoon();}
 }
 const closeTip=()=>{if(!tipId)return;const id=tipId;hideTip();run('hint',{id});};
 function hideTip(){g('context-tip').hidden=true;tipId='';}
 // Lightweight optional tips: never block regular use, no tutorial sub-step navigation.
 function contextual(){
   if(!data||['running','new','paused'].includes(current?.status)){hideTip();return;}
   const seen=data.world.tutorialHints||[];
   if(working)return;const active=tipId&&F.contextual[tipId];
   if(active&&active.page!==page)hideTip();
   if(tipId&&seen.includes(tipId))hideTip();
   const id=page==='play'?(data.game?.mode==='explore'?'explore':'game'):({journey:'journey',sound:'mix',wellness:'wellness',diary:'diary'})[page]||(page==='toys'&&q('[data-theme]:not(:disabled)')?'skin':'');
   if(!id||seen.includes(id)||tipId===id)return;
   const spec=F.contextual[id],target=targetFor(spec);
   if(!target)return;tipId=id;const tip=g('context-tip');set('context-role',names[spec.role]);set('context-title',spec.title);set('context-text',spec.action);tip.hidden=false;
   // Attach the small tip next to the section, not as a new overlay.
   const host=target.closest('.panel,.toy-card,.game-card,.journey-filter')||target.closest('.page')?.firstElementChild;
   if(host&&host.parentElement&&!host.contains(tip))host.before(tip);
 }
 g('context-close').onclick=closeTip;
 g('tutorial-next').onclick=()=>{
   if(working)return;
   if(finishedCard){finishedCard=false;silent();refreshSoon();return;}
   if(gemini){if(lesson.phase==='gemini-model')window.confirmGuideModel?.();else if(lesson.phase==='gemini-ready'){gemini=false;silent();run('hint',{id:'gemini'});}return;}
   if(current?.status==='new')return run('start');
   if(lesson?.destination){manualPage=false;show(lesson.destination);refreshSoon();return;}
   if(lesson?.desktop)return run('desktop');
   if(lesson?.success)return run(current.index===F.steps.length-1?'finish':'next');
 };
 g('tutorial-pause').onclick=()=>run('pause');
 g('tutorial-step-skip').onclick=()=>run('skipStep');
 g('tutorial-skip').onclick=()=>{if(gemini){gemini=false;silent();run('hint',{id:'gemini'});return;}run('skip');};
 g('tutorial-resume').onclick=()=>run('resume');
 g('tutorial-end').onclick=()=>run('skip');
 for(const id of ['tutorial-replay','tutorial-home','tutorial-settings'])g(id).onclick=()=>{
   if(current?.status==='paused'&&id==='tutorial-replay')return run('resume');
   if(current?.status==='running'&&id==='tutorial-replay'){manualPage=false;previousKey='';refreshSoon();return;}
   gemini=false;return run('start');
 };
 g('tutorial-reset-hints').onclick=()=>run('resetHints');
 g('gemini-guide-start').onclick=()=>{if(['new','running','paused'].includes(current?.status))return;gemini=true;hideTip();previousKey='';g('agent-config').open=true;refreshSoon();};
 // Start optional Gemini walkthrough only when deliberately expanding its settings after the core tour.
 g('agent-config').addEventListener('toggle',()=>{
   if(!g('agent-config').open){if(gemini){gemini=false;silent();run('hint',{id:'gemini'});}return;}
   if(page==='agent'&&['finished','skipped'].includes(current?.status)&&!data?.world?.tutorialHints?.includes('gemini')&&!window.agentGuideState?.().configured){gemini=true;previousKey='';refreshSoon();}
 });
 document.addEventListener('click',e=>{const b=e.target.closest('button[data-page]');if(b&&current?.status==='running')manualPage=true;if(e.target.closest('[data-suggest]')){agentInputReady=true;refreshSoon();}},true);
 g('agent-input').addEventListener('input',()=>{agentInputReady=false;refreshSoon();});
 g('agent-input').addEventListener('blur',()=>{agentInputReady=!!g('agent-input').value.trim();setTimeout(refreshSoon,120);});
 for(const id of ['agent-mode','toy-pet','setting-pet','agent-model-list'])g(id).addEventListener('change',refreshSoon);
 window.addEventListener('agent-guide-change',refreshSoon);
 if(typeof MutationObserver==='function')new MutationObserver(refreshSoon).observe(g('agent-chat'),{childList:true,subtree:true,attributes:true,attributeFilter:['data-result']});
 window.addEventListener('resize',()=>queuePosition(true));window.addEventListener('scroll',()=>queuePosition(),true);
 if(typeof ResizeObserver==='function')new ResizeObserver(()=>queuePosition()).observe(card);
 window.renderTutorial=d=>{if(d.world?.tutorial)draw(d.world.tutorial);};if(data)window.renderTutorial(data);
})();
