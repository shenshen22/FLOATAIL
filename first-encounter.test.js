'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),F=require('./first-encounter'),J=require('./missions'),{normalizeWorld}=require('./world');
const started=()=>{const t=F.normalize();F.command(t,'start');return t;};
const state=id=>({...started(),index:F.steps.findIndex(s=>s.id===id)});
const ready={visible:true,movable:true,settingVisible:true,toyReady:true,toyVisible:true};
test('exactly seven core tasks, no hidden/manual sub-step navigation',()=>{
 assert.deepEqual(F.steps.map(s=>s.id),['companions','pet','drag','ball','bed','sound','agent']);
 assert.equal(F.required.length,7);assert.equal(F.command(started(),'record'),false);
});
test('legacy save migration preserves earned/finished and actual progress',()=>{
 const t=F.normalize({version:1,status:'running',index:10,done:['pet','drag','ball','bed','sound','fake','pet']});
 assert.equal(t.version,2);assert.equal(t.index,6);assert.deepEqual(t.done,['companions','pet','drag','ball','bed','sound']);
 assert.deepEqual(F.normalize(t),t);
 assert.equal(F.normalize({version:1,status:'finished',index:13,earned:true}).earned,true);
 assert.equal(F.normalize({version:1,status:'skipped',index:5}).status,'skipped');
 assert.equal(F.normalize({version:1,status:'running',index:10,done:['pet']}).index,2);
 assert.equal(F.normalize({version:2,status:'paused',index:5,done:['pet']}).index,5);
});
test('only current real event counts, pause freezes progress and resume retains it',()=>{
 const t=started();assert(!F.record(t,'pet'));assert(!F.command(t,'next'));assert(F.record(t,'companion'));assert(!F.record(t,'companion'));
 assert(F.command(t,'next'));assert(F.command(t,'pause'));assert(!F.record(t,'pet'));assert(F.command(t,'resume'));assert(F.record(t,'pet'));assert(F.command(t,'next'));assert(F.command(t,'back'));assert(F.command(t,'next'));
});
test('skip final ends unearned; all seven genuine events award once; replay retains badge',()=>{
 const t=started();for(let i=0;i<7;i++)assert(F.command(t,'skipStep'));assert.equal(t.status,'finished');assert(!t.earned);
 F.command(t,'start');for(let i=0;i<7;i++){assert(F.record(t,F.steps[i].event));assert(F.command(t,i===6?'finish':'next'));}assert(t.earned);
 F.command(t,'start');F.command(t,'skip');assert(F.normalize(t).earned);
});
test('old achievements and skin rewards preserved',()=>{const w=normalizeWorld({inventory:{flower:2}});w.journey=J.normalizeJourney(w,{version:1,claimed:['first'],counts:{pet:10},legacy:['mat:flower']});w.tutorial=F.normalize();assert(!J.claim(w,'first-encounter'));assert(J.skinUnlocked(w,'ball','cream'));w.tutorial.earned=true;assert(J.claim(w,'first-encounter'));assert(!J.claim(w,'first-encounter'));assert(J.normalizeJourney(w,w.journey).claimed.includes('first'));assert(J.normalizeJourney(w,w.journey).claimed.includes('first-encounter'));});
test('companion selection and recovery: no visible pets, selected companion, pass-through',()=>{
 assert.equal(F.plan(state('companions'),{}).phase,'summon');assert.equal(F.plan(state('companions'),ready).phase,'choose');
 for(const id of ['pet','drag','ball','bed'])assert.equal(F.plan(state(id),{}).phase,'summon');
 assert.equal(F.plan(state('drag'),{...ready,passive:true}).target,'#pass-banner button');
 assert.equal(F.plan(state('pet'),ready).button,'到桌面摸摸');
 assert.equal(F.plan(state('drag'),ready).button,'到桌面拖曳');
});
test('ball lesson adapts to actual game, wellness session and immobile/missing selection',()=>{
 const t=state('ball');
 assert.equal(F.plan(t,{...ready,session:true}).phase,'stop-session');
 assert.equal(F.plan(t,{...ready,movable:false,settingVisible:false}).phase,'speed-pet');
 assert.equal(F.plan(t,{...ready,movable:false}).phase,'speed');
 assert.equal(F.plan(t,{...ready,toyReady:false}).phase,'select-ball');
 assert.equal(F.plan(t,ready).target,'#ball-start');
 assert.equal(F.plan(t,{...ready,ball:true}).button,'到桌面玩球');
 assert.equal(F.desktopAllowed(t,{...ready,ball:false}),false);assert(F.desktopAllowed(t,{...ready,ball:true}));assert(!F.desktopAllowed(t,{...ready,ball:true,passive:true}));
 F.record(t,'ballDrag');assert.equal(F.plan(t,ready).button,'布置休息角落');assert(!F.desktopAllowed(t,{...ready,ball:true}));
});
test('bed and sound have concrete targets and success does not display extra actions',()=>{
 assert.equal(F.plan(state('bed'),{...ready,toyVisible:false}).target,'#toy-pet');
 assert.equal(F.plan(state('bed'),ready).target,'#mat-start');
 assert.match(F.plan(state('sound'),{soundOn:true}).action,/停止播放/);
 assert.match(F.plan(state('sound'),{}).action,/開始播放/);
 const t=state('sound');F.record(t,'sound');assert(F.plan(t,{}).success);assert.equal(F.plan(t,{}).button,'和夥伴說說話');
});
test('chat automatically guides mode, typing, sending, waiting and decision',()=>{
 const t=state('agent');
 assert.equal(F.plan(t,{cloud:true}).target,'#agent-mode');assert.equal(F.plan(t,{}).target,'#agent-input');
 assert.equal(F.plan(t,{hasText:true}).target,'#agent-send');assert.equal(F.plan(t,{agentBusy:true}).phase,'agent-wait');
 assert.equal(F.plan(t,{pending:true}).target,'proposal');assert.equal(F.plan(t,{pending:true}).button,undefined);
 F.record(t,'localChat');assert.equal(F.plan(t,{}).button,'完成新手旅程');
});
test('optional Gemini settings track actual config data and do not gate core journey',()=>{
 assert.equal(F.geminiPlan({}).target,'#agent-key');assert.equal(F.geminiPlan({keyEntered:true}).target,'#agent-models');
 assert.equal(F.geminiPlan({configured:true,modelsLoaded:true}).target,'#agent-model-list');
 assert.equal(F.geminiPlan({keyEntered:true,modelsLoaded:true,modelChosen:true}).target,'#agent-connect');
 assert.equal(F.geminiPlan({geminiBusy:true}).phase,'gemini-wait');assert.equal(F.geminiPlan({verified:true}).target,'#agent-consent');
});
test('prompt chooses a free vertical region',()=>{assert.equal(F.cardSide({top:10,bottom:160},230,520),'bottom');assert.equal(F.cardSide({top:270,bottom:500},230,520),'top');assert.equal(F.cardSide({top:120,bottom:420},230,520),null);});
