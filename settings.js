'use strict';
const DEFAULT_PET={size:100,speed:50,activity:35,top:true,hearts:true,visible:true};
const number=(v,d,min,max)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,Math.round(v))):d;
const bool=(v,d)=>typeof v==='boolean'?v:d;
const safeId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,40}$/.test(id)&&!['__proto__','constructor','prototype'].includes(id);
function petSettings(x={}){x=x&&typeof x==='object'?x:{};return {size:number(x.size,100,50,150),speed:number(x.speed,50,0,100),activity:number(x.activity,35,0,100),top:bool(x.top,true),hearts:bool(x.hearts,true),visible:bool(x.visible,true)};}
function normalize(x,ids){x=x&&typeof x==='object'?x:{};ids=ids.filter(safeId);const pets=Object.fromEntries(ids.map(id=>[id,petSettings(x.pets?.[id])]));const active=Array.isArray(x.active)?[...new Set(x.active.filter(id=>ids.includes(id)))].slice(0,3):ids.slice(0,1);return {pets,active,social:bool(x.social,true),remind:bool(x.remind,false),remindMinutes:number(x.remindMinutes,30,5,120)};}
function nextState(current,r,activity){if(current==='sleep')return 'stretch';if(current==='stretch')return 'idle';if(current==='happy'||current==='play')return 'idle';const walk=.18+.60*activity/100;return r<walk?'walk':r<walk+.16?'idle':r<walk+.30?'sit':'sleep';}
function maskHit(mask,cursor,bounds,facing=1){if(typeof mask!=='string'||mask.length!==2304)return null;const size=Math.min(bounds.width,bounds.height);let x=(cursor.x-bounds.x-(bounds.width-size)/2)/size,y=(cursor.y-bounds.y-(bounds.height-size))/size;if(facing<0)x=1-x;if(x<0||x>=1||y<0||y>=1)return false;return mask[Math.floor(y*48)*48+Math.floor(x*48)]==='1';}
module.exports={DEFAULT_PET,petSettings,normalize,safeId,nextState,maskHit};
