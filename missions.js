'use strict';
const {ITEMS}=require('./world');
const COUNTERS=['pet','bat','light','find','rest','seconds','breath','focus','relax'];
const LEGACY={ 'ball:stardust':'stardust','ball:acorn':'acorn','ball:shell':'shell','mat:leaf':'leaf','mat:flower':'flower','mat:feather':'feather'};
const M=[
 ['first-encounter','新手','初次相遇 · 旅程啟程','完成導覽與實際操作','tutorial',1,null,'初次相遇徽章'],
 ['first','新手','初次相遇','撫摸夥伴','pet',10,'ball:cream','奶油絨球'],
 ['play','新手','玩耍好夥伴','夥伴有效推球','bat',15,'ball:oat','燕麥毛線球'],
 ['light','永久','追光旅人','收集星塵','light',10,'ball:stardust','焦糖毛線球'],
 ['find','永久','小小探險家','收集自然小物','find',10,'ball:acorn','暖灰毛線球'],
 ['nature','永久','自然收藏家','收藏不同種類','types',6,'ball:shell','鼠尾草毛線球'],
 ['nap','新手','午後小憩','抵達睡窩休息','rest',5,'mat:feather','奶油絨毛窩'],
 ['leaves','永久','森林漫步','收藏葉片','leaf',5,'mat:leaf','灰綠棉麻窩'],
 ['company','永久','日常陪伴','可見陪伴分鐘','minutes',60,'mat:flower','米棕格紋窩'],
 ['quiet','永久','片刻寧靜','抵達睡窩休息','rest',15,'mat:knit','奶油針織窩'],
 ['best','永久','默契夥伴','夥伴有效推球','bat',50,'mat:velvet','暖灰柔絨窩'],
 ['breathe3','永久','慢慢呼吸','完成呼吸練習','breath',3,null,'微風徽章'],
 ['focus3','永久','安靜的專注','完成專注計時','focus',3,null,'專注徽章'],
 ['rest3','永久','留給自己的片刻','完成放空休息','relax',3,null,'休息徽章'],
 ['hidden100','隱藏','百寶箱','收藏自然小物','find',100,null,'百寶箱徽章'],
 ['hidden50','隱藏','掌心的信任','撫摸夥伴','pet',50,null,'掌心徽章'],
 ['hidden10','隱藏','微光滿屋','收集星塵','light',30,null,'微光徽章']
].map(([id,group,name,description,metric,target,skin,reward])=>({id,group,name,description,metric,target,skin,reward}));
const D=[['daily-pet','今日摸摸','pet',3,'撫摸夥伴'],['daily-play','今日玩耍','bat',3,'夥伴有效推球'],['daily-rest','今日小憩','rest',1,'抵達睡窩休息']].map(([id,name,metric,target,description])=>({id,group:'每日',name,metric,target,description,reward:'日常印章'}));
const safe=n=>Number.isFinite(n)?Math.max(0,Math.min(1e9,Math.floor(n))):0;
const counts=raw=>Object.fromEntries(COUNTERS.map(k=>[k,safe(raw?.[k])]));
function day(now=Date.now()){const d=new Date(now);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function normalizeJourney(w,raw,now=Date.now()){
 const fresh=raw?.version!==1, c=counts(raw?.counts);if(fresh){c.light=w.inventory.stardust;c.find=Object.keys(ITEMS).filter(k=>k!=='stardust').reduce((n,k)=>n+w.inventory[k],0);}
 const claimed=M.filter(m=>Array.isArray(raw?.claimed)&&raw.claimed.includes(m.id)).map(m=>m.id);
 const legacy=Object.keys(LEGACY).filter(k=>fresh?w.inventory[LEGACY[k]]>0:Array.isArray(raw?.legacy)&&raw.legacy.includes(k));
 const daily={date:day(now),counts:counts(raw?.daily?.date===day(now)?raw.daily.counts:null),claimed:D.filter(m=>raw?.daily?.date===day(now)&&Array.isArray(raw.daily.claimed)&&raw.daily.claimed.includes(m.id)).map(m=>m.id)};
 return {version:1,counts:c,claimed,legacy,daily,stamps:safe(raw?.stamps)};
}
function rollover(j,now=Date.now()){const date=day(now);if(j.daily.date===date)return false;j.daily={date,counts:counts(),claimed:[]};return true;}
function record(j,key,n=1,now=Date.now()){if(!COUNTERS.includes(key)||!Number.isFinite(n)||n<=0)return false;rollover(j,now);j.counts[key]=safe(j.counts[key]+n);j.daily.counts[key]=safe(j.daily.counts[key]+n);return true;}
function value(w,m){const j=w.journey;if(m.metric==='tutorial')return w.tutorial?.earned?1:0;if(m.metric==='types')return Object.values(w.inventory).filter(n=>n>0).length;if(m.metric==='leaf')return w.inventory.leaf;if(m.metric==='minutes')return Math.floor(j.counts.seconds/60);return (m.group==='每日'?j.daily.counts:j.counts)[m.metric]||0;}
function claim(w,id,now=Date.now()){const j=w.journey;rollover(j,now);const m=[...M,...D].find(m=>m.id===id);if(!m)return false;const list=m.group==='每日'?j.daily.claimed:j.claimed;if(list.includes(id)||value(w,m)<m.target||(m.skin&&j.legacy.includes(m.skin)))return false;list.push(id);if(m.group==='每日')j.stamps=safe(j.stamps+1);return true;}
function skinUnlocked(w,kind,key){const id=kind+':'+key;return key==='base'||!!w.journey&&(w.journey.legacy.includes(id)||M.some(m=>m.skin===id&&w.journey.claimed.includes(m.id)));}
function view(w){const j=w.journey;return [...M,...D].map(m=>{const progress=Math.min(m.target,value(w,m)),legacy=!!m.skin&&j.legacy.includes(m.skin),claimed=legacy||(m.group==='每日'?j.daily.claimed:j.claimed).includes(m.id);if(m.group==='隱藏'&&progress<m.target&&!claimed)return {id:m.id,group:m.group,name:'未發現的成就',hidden:true};return {...m,progress,claimed,legacy};});}
module.exports={M,D,normalizeJourney,rollover,record,claim,skinUnlocked,view,day};
