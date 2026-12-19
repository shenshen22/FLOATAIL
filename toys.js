'use strict';
// Coordinates are Electron screen DIP; velocities are DIP/sec.
const {skinUnlocked,M}=require('./missions');
const THEMES={
 ball:{base:{name:'暖棕毛線球'},cream:{name:'奶油絨球'},oat:{name:'燕麥毛線球'},stardust:{name:'焦糖毛線球'},acorn:{name:'暖灰毛線球'},shell:{name:'鼠尾草毛線球'}},
 mat:{base:{name:'奶茶燈芯絨窩'},feather:{name:'奶油絨毛窩'},leaf:{name:'灰綠棉麻窩'},flower:{name:'米棕格紋窩'},knit:{name:'奶油針織窩'},velvet:{name:'暖灰柔絨窩'}}
};
function unlocked(world,kind,key){return Object.hasOwn(THEMES,kind)&&Object.hasOwn(THEMES[kind],key)&&skinUnlocked(world,kind,key);}
function themeView(world){return Object.fromEntries(Object.entries(THEMES).map(([kind,entries])=>[kind,Object.fromEntries(Object.entries(entries).map(([key,v])=>[key,{...v,unlocked:unlocked(world,kind,key),mission:M.find(m=>m.skin===kind+':'+key)?.id||null}]))]));}
function normalizeThemes(world,raw){return Object.fromEntries(['ball','mat'].map(k=>[k,unlocked(world,k,raw?.[k])?raw[k]:'base']));}
function bounds(a,w,h){return {left:a.x+Math.min(w/2,a.width/2),right:a.x+a.width-Math.min(w/2,a.width/2),top:a.y+Math.min(h/2,a.height/2),bottom:a.y+a.height-Math.min(h/2,a.height/2)};}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function clampPoint(x,y,a,w,h){const b=bounds(a,w,h);return {x:clamp(x,b.left,b.right),y:clamp(y,b.top,b.bottom)};}
function limit(vx,vy,max=850){const n=Math.hypot(vx,vy);return n>max?{vx:vx*max/n,vy:vy*max/n}:{vx,vy};}
function advanceBall(t,dt,a){dt=clamp(dt,0,.09);const b=bounds(a,t.w,t.h);let vx=t.vx,vy=t.vy,x=t.x+vx*dt,y=t.y+vy*dt;if(x<=b.left){x=b.left;vx=Math.abs(vx)*.70;}else if(x>=b.right){x=b.right;vx=-Math.abs(vx)*.70;}if(y<=b.top){y=b.top;vy=Math.abs(vy)*.70;}else if(y>=b.bottom){y=b.bottom;vy=-Math.abs(vy)*.70;}const f=Math.exp(-1.65*dt);vx*=f;vy*=f;if(Math.hypot(vx,vy)<9)vx=vy=0;return {x,y,vx,vy};}
function bat(t,pet,a){let dx=t.x-(pet.x+pet.w/2),dy=t.y-(pet.y+pet.h/2);if(Math.hypot(dx,dy)<1){dx=pet.facing||1;dy=0;}const n=Math.hypot(dx,dy),b=bounds(a,t.w,t.h);let vx=dx/n*260,vy=dy/n*260;if((t.x<=b.left+12&&vx<0)||(t.x>=b.right-12&&vx>0))vx=-vx;if((t.y<=b.top+12&&vy<0)||(t.y>=b.bottom-12&&vy>0))vy=-vy;return {vx,vy};}
// Sleep PNG has transparent padding below the paws; mat center aligns to this anchor.
function bedTarget(p,t,a){return clampPoint(t.x,t.y-p.h*.12,a,p.w,p.h);}
module.exports={THEMES,unlocked,themeView,normalizeThemes,clampPoint,limit,advanceBall,bat,bedTarget};
