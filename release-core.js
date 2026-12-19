'use strict';
const fs=require('node:fs'),path=require('node:path');
const {normalize}=require('./settings'),{normalizeWorld}=require('./world'),journey=require('./missions'),wellness=require('./wellness'),agent=require('./agent'),encounter=require('./first-encounter'),{normalizeThemes,unlocked}=require('./toys');
const VERSION='0.9.1',MAX=1024*1024;
const names={settings:'floatail-v03-settings.json',world:'floatail-v04-world.json',pending:'floatail-import-pending.json',previous:'floatail-before-import.json'};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v);
function clean(settings,raw,ids){
 const w=normalizeWorld(raw);
 w.tutorial=encounter.normalize(raw.tutorial);
 w.tutorialHints=Array.isArray(raw.tutorialHints)?[...new Set(raw.tutorialHints.filter(id=>Object.hasOwn(encounter.contextual,id)||id==='gemini'))]:[];
 w.geminiModel=agent.modelID(raw.geminiModel)||'';
 w.wellness=wellness.normalize(raw.wellness);
 w.journey=journey.normalizeJourney(w,raw.journey);
 w.diary=agent.normalizeDiary(raw.diary,w.journey.daily);
 w.toyThemes=normalizeThemes(w,raw.toyThemes);
 w.bedThemes=Object.fromEntries(ids.filter(id=>unlocked(w,'mat',raw.bedThemes?.[id])).map(id=>[id,raw.bedThemes[id]]));
 return {settings:normalize(settings,ids),world:w};
}
function backup(settings,world,ids){
 const c=clean(settings,world,ids);
 return {format:'FLOATAIL_BACKUP',version:1,createdAt:new Date().toISOString(),...c};
}
function parse(text,ids){
 if(typeof text!=='string'||Buffer.byteLength(text)>MAX)throw Error('備份檔超過大小限制。');
 let b;try{b=JSON.parse(text);}catch{throw Error('備份不是有效 JSON。');}
 if(!obj(b)||b.format!=='FLOATAIL_BACKUP'||b.version!==1||!obj(b.settings)||!obj(b.world)||!obj(b.settings.pets)||!Array.isArray(b.settings.active)||!obj(b.world.inventory)||!obj(b.world.journey)||!obj(b.world.tutorial))throw Error('不支援或不完整的 FLOATAIL 備份。');
 return backup(b.settings,b.world,ids);
}
function read(file,ids){if(!fs.statSync(file).isFile()||fs.statSync(file).size>MAX)throw Error('備份檔不正確或太大。');return parse(fs.readFileSync(file,'utf8'),ids);}
function atomic(file,value){const tmp=file+'.tmp';try{fs.writeFileSync(tmp,JSON.stringify(value,null,2),'utf8');fs.renameSync(tmp,file);}finally{fs.rmSync(tmp,{force:true});}}
function stage(dir,imported,current){atomic(path.join(dir,names.previous),current);atomic(path.join(dir,names.pending),imported);}
function applyPending(dir,ids){const p=path.join(dir,names.pending);if(!fs.existsSync(p))return false;const b=read(p,ids);atomic(path.join(dir,names.settings),b.settings);atomic(path.join(dir,names.world),b.world);fs.rmSync(p);return true;}
// Fixed event codes only; no raw errors, keys, paths, conversation or personal content.
const events=new Set(['START','QUIT','RENDERER_EXIT','SAVE_SETTINGS_FAILED','SAVE_WORLD_FAILED','IMPORT_STAGED','IMPORT_APPLIED','IMPORT_FAILED','STARTUP_FAILED']);
function diagnostic(dir,event){if(!events.has(event))return;try{const f=path.join(dir,'floatail-diagnostics.log');if(fs.existsSync(f)&&fs.statSync(f).size>65536)fs.renameSync(f,f+'.old');fs.appendFileSync(f,new Date().toISOString()+' '+event+'\n','utf8');}catch{}}
function loginSupported(app,platform=process.platform,env=process.env){return platform==='win32'&&app.isPackaged===true&&!env.PORTABLE_EXECUTABLE_FILE&&typeof app.setLoginItemSettings==='function';}
module.exports={VERSION,names,backup,parse,read,atomic,stage,applyPending,diagnostic,loginSupported};
