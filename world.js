'use strict';
const ITEMS={stardust:{name:'星塵',symbol:'✦',story:'光點停留的一瞬，成了可以收藏的小小星光。'},feather:{name:'羽毛',symbol:'羽',story:'一片輕盈的羽毛，提醒我們不必一直匆忙。'},acorn:{name:'橡實',symbol:'果',story:'一顆小小的種子，收藏尚未發生的可能。'},shell:{name:'貝殼',symbol:'螺',story:'把海邊的片刻安靜帶回桌面。'},leaf:{name:'葉片',symbol:'葉',story:'一片落葉，記錄季節的變化。'},flower:{name:'花瓣',symbol:'花',story:'偶然遇見的小小美好。'}};
const SCENES=['woodland','moon','shore'];const SLOTS=12;
const valid=k=>typeof k==='string'&&Object.hasOwn(ITEMS,k);
function normalizeWorld(x){x=x&&typeof x==='object'?x:{};const inventory=Object.fromEntries(Object.keys(ITEMS).map(k=>[k,Number.isSafeInteger(x.inventory?.[k])?Math.max(0,Math.min(99,x.inventory[k])):0]));const placed=Array(SLOTS).fill(null);const used={};if(Array.isArray(x.placed))for(let i=0;i<SLOTS;i++){const k=x.placed[i];if(valid(k)&&(used[k]||0)<inventory[k]){placed[i]=k;used[k]=(used[k]||0)+1;}}return {inventory,placed,scene:SCENES.includes(x.scene)?x.scene:'woodland'};}
function award(w,k){if(!valid(k)||w.inventory[k]>=99)return false;w.inventory[k]++;return true;}
function available(w,k){return valid(k)?w.inventory[k]-w.placed.filter(v=>v===k).length:0;}
function placeItem(w,k,slot){if(!Number.isInteger(slot)||slot<0||slot>=SLOTS||!valid(k))return false;if(w.placed[slot]===k)return true;if(available(w,k)<=0)return false;w.placed[slot]=k;return true;}
function removeItem(w,slot){if(!Number.isInteger(slot)||slot<0||slot>=SLOTS)return false;w.placed[slot]=null;return true;}
function targetInArea(x,y,a,w,h){const cx=Math.min(a.width/2,w/2),cy=Math.min(a.height/2,h/2);return {x:Math.max(a.x+cx,Math.min(x,a.x+a.width-cx)),y:Math.max(a.y+cy,Math.min(y,a.y+a.height-cy))};}
function discoveryPoint(a,p,r=Math.random){let angle=r()*Math.PI*2,dist=145+r()*115;return targetInArea(p.x+p.w/2+Math.cos(angle)*dist,p.y+p.h/2+Math.sin(angle)*dist,a,Math.max(80,p.w),Math.max(80,p.h));}
function lightContact(g,d,now,radius){if(d>radius*1.5){g.armed=true;g.nearSince=null;return false;}if(d>radius||!g.armed){g.nearSince=null;return false;}if(g.nearSince===null)g.nearSince=now;if(now-g.nearSince<450||now-g.lastReward<2500)return false;g.armed=false;g.nearSince=null;g.lastReward=now;return true;}
module.exports={ITEMS,SCENES,SLOTS,normalizeWorld,award,available,placeItem,removeItem,targetInArea,discoveryPoint,lightContact};
