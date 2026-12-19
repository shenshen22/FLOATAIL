'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),F=require('./first-encounter');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
test('control HTML has unique IDs, all scripts and static renderer bindings',()=>{const html=read('control.html'),ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(ids.length,new Set(ids).size);for(const m of html.matchAll(/<script src="([^"]+)"/g))assert(fs.existsSync(path.join(__dirname,m[1])));for(const f of ['tutorial-ui.js','agent-ui.js','control.js','cozy-ui.js','soundscape.js'])for(const m of read(f).matchAll(/(?:\$|g)\(['"]([^'"]+)['"]\)/g))assert(ids.includes(m[1]),f+': '+m[1]);for(const s of F.steps){assert(ids.includes(s.page));if(s.target.startsWith('#'))assert(ids.includes(s.target.slice(1)));else assert(new RegExp('class="[^"]*\\b'+s.target.slice(1)+'\\b').test(html),s.target);}});
test('all reachable lesson and optional hint selectors exist, without old manual sub-step controls',()=>{
 const html=read('control.html'),selectors=new Set(),t=F.normalize();
 F.command(t,'start');
 const contexts=[{}, {visible:true,movable:true,toyReady:true,toyVisible:true}, {visible:true,passive:true}, {visible:true,session:true}, {visible:true,settingVisible:true},{visible:true,movable:true,ball:true},{visible:true,movable:true,toyReady:false},{cloud:true},{hasText:true},{agentBusy:true},{pending:true}];
 for(let i=0;i<F.steps.length;i++){t.index=i;for(const c of contexts){const p=F.plan(t,c);if(p.target)selectors.add(p.target);}}
 for(const p of Object.values(F.contextual))selectors.add(p.target);
 for(const c of [{},{keyEntered:true},{configured:true,modelsLoaded:true},{configured:true,modelsLoaded:true,modelChosen:true},{verified:true}])selectors.add(F.geminiPlan(c).target);
 for(const target of selectors){if(target?.startsWith('#'))assert(html.includes('id="'+target.split(' ')[0].slice(1)+'"'),target);else if(target?.startsWith('.'))assert(new RegExp('class="[^"]*\\b'+target.split(' ')[0].slice(1)+'\\b').test(html),target);}
 assert(!html.includes('id="tutorial-more"'));assert(!html.includes('id="tutorial-locate"'));assert(!html.includes('id="tutorial-back"'));
 assert.match(html,/<progress id="tutorial-bar" max="7"/);assert.match(html,/<button id="tutorial-next"[^>]*hidden/);
});
