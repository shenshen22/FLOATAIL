'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),F=require('./first-encounter');
function harness(initial={}){
 const html=fs.readFileSync(require.resolve('./control.html'),'utf8'),source=fs.readFileSync(require.resolve('./tutorial-ui.js'),'utf8');
 const byId={},attributes=new Map(),listeners={},jobs=[],frames=[],calls=[],chosen=[];
 function make(id=''){
   const events={};const n={id,hidden:false,textContent:'',value:'',disabled:false,offsetHeight:170,open:false,dataset:{},style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},children:[],
      addEventListener(name,fn){(events[name]??=[]).push(fn);},fire(name){for(const fn of events[name]||[])fn({target:n});},
      getAttribute(k){return attributes.get(id+':'+k)||null;},setAttribute(k,v){attributes.set(id+':'+k,String(v));},
      getBoundingClientRect(){return {left:250,top:48,right:550,bottom:105};},scrollIntoView(){},querySelector(){return null;},closest(){return null;},prepend(x){this.children.unshift(x);chosen.push(x);},remove(){const i=chosen.indexOf(this);if(i>=0)chosen.splice(i,1);}
   };return n;
 }
 for(const m of html.matchAll(/\bid="([^"]+)"/g))byId[m[1]]=make(m[1]);
 const happy=make();happy.dataset={petAction:'happy',id:'mori'};happy.parentElement=make();happy.parentElement.querySelector=()=>chosen[0]||null;
 let proposal=null,agentState={configured:false,modelsLoaded:false,modelChosen:false};
 const query=s=>{
   if(s==='#agent-chat .agent-proposal:not([data-result])')return proposal;
   if(s==='#agent-chat .agent-proposal:not([data-result]) .actions')return proposal;
   if(s==='#pet-list [data-lesson-choose]')return chosen[0]||null;
   if(s==='#pass-banner button')return byId['pass-banner'];
   if(s.startsWith('#')&&/^#[\w-]+$/.test(s))return byId[s.slice(1)]||null;
   return null;
 };
 const doc={getElementById:id=>byId[id],documentElement:make('html'),querySelector:query,querySelectorAll:s=>s==='[data-lesson-choose]'?chosen.slice():s==='#pet-list [data-pet-action="happy"]'?[happy]:[],createElement:()=>make(),addEventListener(){}};
 byId['agent-mode'].value='local';byId['toy-pet'].value='mori';byId['setting-pet'].value='mori';
 const data={world:{tutorial:F.normalize(),tutorialHints:[]},settings:{pets:{mori:{speed:50}}},pets:[{id:'mori',visible:true}],toys:{ball:null},wellness:{soundOn:false},shortcutStatus:{'Control+Alt+M':true},...initial};
 const ctx={document:doc,FirstEncounter:F,data,page:'home',innerWidth:960,innerHeight:680,queueMicrotask:f=>jobs.push(f),requestAnimationFrame:f=>frames.push(f),setTimeout:()=>1,clearTimeout:()=>{},ResizeObserver:class{observe(){}},MutationObserver:class{observe(){}},console};
 ctx.window=ctx;ctx.addEventListener=(name,fn)=>{(listeners[name]??=[]).push(fn);};ctx.scrollBy=()=>{};
 ctx.agentGuideState=()=>agentState;ctx.confirmGuideModel=()=>{agentState.modelChosen=true;emit('agent-guide-change');};
 ctx.show=p=>{ctx.page=p;ctx.renderTutorial(data);};
 ctx.act=async a=>{calls.push(a);if(a.command==='choose'&&a.id==='mori')F.record(data.world.tutorial,'companion');else if(a.command==='hint')data.world.tutorialHints.push(a.id);else if(a.command==='resetHints')data.world.tutorialHints=[];else F.command(data.world.tutorial,a.command);ctx.renderTutorial(data);};
 function emit(name){for(const fn of listeners[name]||[])fn();}
 vm.runInNewContext(source,ctx,{filename:'tutorial-ui.js'});
 function flush(){for(let i=0;i<100&&(jobs.length||frames.length);i++){while(jobs.length)jobs.shift()();while(frames.length)frames.shift()();}assert(!jobs.length&&!frames.length,'draw must settle');}
 const render=()=>{ctx.renderTutorial(data);flush();};
 const click=async id=>{byId[id].onclick();await new Promise(r=>setImmediate(r));flush();};
 render();return {byId,data,ctx,chosen,calls,render,click,flush,emit,proposal:()=>{proposal=make();data.tutorialAwaitingProposal=true;},setAgent:s=>{agentState=s;emit('agent-guide-change');flush();}};
}
test('renderer uses actual task labels and no next button until action completes',async()=>{
 const h=harness(),n=h.byId;
 assert.equal(n['tutorial-next'].textContent,'開始旅程');await h.click('tutorial-next');assert.equal(h.ctx.page,'companions');
 assert.equal(n['tutorial-progress'].textContent,'新手旅程 1 / 7');assert(n['tutorial-next'].hidden);assert.equal(h.chosen.length,1);
 h.chosen[0].onclick();await new Promise(r=>setImmediate(r));h.flush();assert.equal(n['tutorial-next'].textContent,'學習摸摸夥伴');
 await h.click('tutorial-next');assert.equal(n['tutorial-next'].textContent,'到桌面摸摸');await h.click('tutorial-next');assert.equal(h.calls.at(-1).command,'desktop');
 F.record(h.data.world.tutorial,'pet');h.render();assert.equal(n['tutorial-next'].textContent,'學習移動夥伴');await h.click('tutorial-next');
 await h.click('tutorial-pause');assert(n['tutorial-layer'].hidden);assert(!n['lesson-resume'].hidden);await h.click('tutorial-resume');assert(!n['tutorial-layer'].hidden);assert.equal(n['tutorial-next'].textContent,'到桌面拖曳');
});
test('renderer advances input -> send -> confirmation -> completed automatically',()=>{
 const h=harness();const n=h.byId;F.command(h.data.world.tutorial,'start');h.data.world.tutorial.index=6;
 n['agent-input'].getBoundingClientRect=()=>({left:280,top:180,right:700,bottom:280});n['agent-send'].getBoundingClientRect=()=>({left:605,top:300,right:700,bottom:338});
 n['agent-mode'].value='cloud';h.render();assert.equal(h.ctx.page,'agent');assert.match(n['tutorial-text'].textContent,/本機規則/);assert(n['tutorial-next'].hidden);
 n['agent-mode'].value='local';n['agent-mode'].fire('change');h.flush();assert.match(n['tutorial-text'].textContent,/想聽雨聲/);assert.equal(n['tutorial-spot'].style.left,'274px');assert.equal(n['tutorial-spot'].style.height,'112px');
 n['agent-input'].value='想聽雨聲';n['agent-input'].fire('input');h.flush();assert.match(n['tutorial-text'].textContent,/送出訊息/);assert(n['tutorial-next'].hidden);assert.equal(n['tutorial-spot'].style.left,'599px');assert.equal(n['tutorial-spot'].style.top,'294px');
 h.proposal();h.render();assert.match(n['tutorial-text'].textContent,/確認執行.*取消/);assert(n['tutorial-next'].hidden);
 F.record(h.data.world.tutorial,'localChat');h.render();assert.equal(n['tutorial-next'].textContent,'完成新手旅程');assert(!n['tutorial-next'].hidden);
});
test('renderer pauses and never forces optional cloud on user; explicit model choice advances setup',async()=>{
 const h=harness();const n=h.byId;await h.click('tutorial-skip');assert(h.byId['tutorial-layer'].hidden);
 h.ctx.show('agent');h.flush();assert(n['tutorial-layer'].hidden);
 await h.click('gemini-guide-start');assert.match(n['tutorial-text'].textContent,/API Key/);
 h.setAgent({keyEntered:true});assert.match(n['tutorial-text'].textContent,/讀取可用模型/);
 h.setAgent({keyEntered:true,modelsLoaded:true});assert.equal(n['tutorial-next'].textContent,'使用目前模型');
 await h.click('tutorial-next');assert.match(n['tutorial-text'].textContent,/測試連線/);
 await h.click('tutorial-skip');assert(n['tutorial-layer'].hidden);assert(h.data.world.tutorialHints.includes('gemini'));
});
test('final reward card appears once after completion and closes without restarting',async()=>{
 const h=harness(),n=h.byId,t=h.data.world.tutorial;
 F.command(t,'start');
 for(let i=0;i<7;i++){t.index=i;F.record(t,F.steps[i].event);}
 h.render();assert.equal(n['tutorial-next'].textContent,'完成新手旅程');
 await h.click('tutorial-next');assert.equal(t.status,'finished');assert.match(n['tutorial-text'].textContent,/紀念徽章/);
 await h.click('tutorial-next');assert(n['tutorial-layer'].hidden);assert(t.earned);
});
