'use strict';
const TRACKS=['rain','ocean','forest','fire'];
const DEFAULT_MIX={rain:55,ocean:0,forest:0,fire:0};
const PRESETS={
 rain:{name:'雨窗片刻',kind:'breath',minutes:3,mix:{rain:65,ocean:0,forest:0,fire:0}},
 sea:{name:'海邊放空',kind:'rest',minutes:5,mix:{rain:0,ocean:70,forest:0,fire:0}},
 night:{name:'夜晚的陪伴',kind:'rest',minutes:10,mix:{rain:20,ocean:0,forest:0,fire:55}},
 focus:{name:'森林專注',kind:'focus',minutes:25,mix:{rain:0,ocean:0,forest:50,fire:0}}
};
const clamp=(v,lo,hi,fallback)=>typeof v==='number'&&Number.isFinite(v)?Math.max(lo,Math.min(hi,Math.round(v))):fallback;
function mix(raw,base=DEFAULT_MIX){return Object.fromEntries(TRACKS.map(k=>[k,clamp(raw?.[k],0,100,base[k])]));}
function musicURL(raw){if(typeof raw!=='string'||raw.length>2048)return null;try{const u=new URL(raw.trim());if(u.protocol!=='https:'||u.username||u.password||u.port)return null;const host=u.hostname;const ok=(['youtube.com','www.youtube.com','music.youtube.com','m.youtube.com'].includes(host)&&(['/watch','/playlist'].includes(u.pathname)||/^\/live\/[\w-]+$/.test(u.pathname)))||(host==='youtu.be'&&/^\/[\w-]+$/.test(u.pathname))||(host==='open.spotify.com'&&/^\/(?:intl-[a-z]+\/)?(?:track|album|playlist|episode|show|artist)\/[A-Za-z0-9]+\/?$/.test(u.pathname));return ok?u.href:null;}catch{return null;}}
function musicEntry(raw){const url=musicURL(raw?.url),title=typeof raw?.title==='string'?raw.title.trim().slice(0,80):'';return url&&title?{title,url}:null;}
function normalize(raw){const links=[];if(Array.isArray(raw?.links))for(const x of raw.links){const e=musicEntry(x);if(e&&!links.some(y=>y.url===e.url)&&links.length<40)links.push(e);}return {mix:mix(raw?.mix),master:clamp(raw?.master,0,100,45),links,stats:Object.fromEntries(['breath','focus','rest','minutes'].map(k=>[k,clamp(raw?.stats?.[k],0,1e9,0)]))};}
function duration(kind,minutes){const ranges={breath:[1,10,3],focus:[5,120,25],rest:[1,30,5]};if(!Object.hasOwn(ranges,kind))return null;const [lo,hi,d]=ranges[kind];return clamp(minutes,lo,hi,d);}
function start(kind,minutes,now=Date.now(),preset=null){const m=duration(kind,minutes);if(m===null)return null;return {kind,minutes:m,totalMs:m*60000,elapsedMs:0,last:now,paused:false,preset};}
// Ignore suspend/large clock jumps; count only active running intervals.
function advance(s,now=Date.now()){if(!s)return false;const dt=now-s.last;s.last=now;if(!s.paused&&dt>=0&&dt<=5000)s.elapsedMs=Math.min(s.totalMs,s.elapsedMs+dt);return s.elapsedMs>=s.totalMs;}
function view(s){return s?{kind:s.kind,minutes:s.minutes,totalMs:s.totalMs,elapsedMs:s.elapsedMs,paused:s.paused,preset:s.preset}:null;}
function complete(prefs,s){if(!s||s.elapsedMs<s.totalMs||s.completed)return false;s.completed=true;prefs.stats[s.kind]=Math.min(1e9,prefs.stats[s.kind]+1);prefs.stats.minutes=Math.min(1e9,prefs.stats.minutes+s.minutes);return true;}
function addLink(prefs,raw){const e=musicEntry(raw);if(!e||prefs.links.length>=40||prefs.links.some(x=>x.url===e.url))return false;prefs.links.push(e);return true;}
module.exports={TRACKS,PRESETS,DEFAULT_MIX,mix,normalize,musicURL,addLink,start,advance,view,complete,clamp};
