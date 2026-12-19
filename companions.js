'use strict';
// Pure shared behaviour helpers. All positions use desktop DIP, not PNG pixels.
const PROFILES={mori:{speed:1,fps:8,activity:0,rest:1,bat:1,social:.35,bed:.12,personality:'溫柔、沉穩、優雅；偏好安靜陪伴、音樂及呼吸練習。'},mochi:{speed:.75,fps:9,activity:-12,rest:1.15,bat:.60,social:.22,bed:.31,personality:'害羞、好奇、細膩；偏好小跳、自然探索及安靜休息。'},haru:{speed:1.25,fps:10,activity:18,rest:.7,bat:1.35,social:.65,bed:.33,personality:'開朗、活潑、親切；偏好遊戲與陪伴，尊重使用者想安靜的需求。'}};
const profile=id=>Object.hasOwn(PROFILES,id)?PROFILES[id]:PROFILES.mori;
const HOP=[0,1.15,2.05,1.75,1.05,0]; // mean = 1; art contains airborne height; no extra Y offset.
function hopAdvance(phase,dt,fps=9){let cursor=phase,frames=Math.max(0,Math.min(.2,dt))*fps,travel=0;while(frames>1e-8){const i=Math.floor(cursor)%6,part=Math.min(frames,Math.floor(cursor)+1-cursor);travel+=part*HOP[i]/fps;cursor=(cursor+part)%6;frames-=part;}return {phase:cursor,frame:Math.floor(cursor),travel};}
function selectParticipants(ids,available){return [...new Set(Array.isArray(ids)?ids:[])].filter(id=>available.includes(id)).slice(0,3);}
const center=p=>({x:p.x+p.w/2,y:p.y+p.h/2});
const distance=(p,t)=>{const c=center(p);return Math.hypot(c.x-t.x,c.y-t.y);};
function nearest(ps,t){return [...ps].sort((a,b)=>distance(a,t)-distance(b,t))[0];}
function nextTurn(ids,id){return ids[(ids.indexOf(id)+1)%ids.length]||null;}
function spacing(a,b){return Math.max(34,(a.w+b.w)*.34);}
function avoid(a,b){const A=center(a),B=center(b),dx=A.x-B.x,dy=A.y-B.y,d=Math.hypot(dx,dy),r=spacing(a,b);if(d>=r)return null;const n=d||1;return {x:(d?dx/n:a.id.localeCompare(b.id)<0?-1:1)*(r-d),y:(d?dy/n:0)*(r-d)};}
function waitingTarget(target,i,p,a){const r=Math.max(95,p.w*.85),angles=[-Math.PI/2,Math.PI/2,0,Math.PI,Math.PI/4,-Math.PI/4,3*Math.PI/4,-3*Math.PI/4];const clamp=(v,lo,hi)=>Math.min(Math.max(v,lo),Math.max(lo,hi));let candidates=angles.map(angle=>({x:target.x+Math.cos(angle)*r,y:target.y+Math.sin(angle)*r}));if(a){candidates=candidates.map(q=>({x:clamp(q.x,a.x+p.w/2,a.x+a.width-p.w/2),y:clamp(q.y,a.y+p.h/2,a.y+a.height-p.h/2)}));const valid=candidates.filter(q=>Math.hypot(q.x-target.x,q.y-target.y)>=r*.77);if(valid.length)candidates=valid;}const first=candidates[0];if(i>0){const distant=candidates.filter(q=>Math.hypot(q.x-first.x,q.y-first.y)>=r);if(distant.length)return distant[(i-1)%distant.length];}return candidates[Math.max(0,i)%candidates.length];}
// The PNGs have different amounts of transparent padding. These offsets are
// calibrated from the original sleep art and six existing bed/rim assets.
function bedPosition(p,t,a,x=t.x,y=t.y){
 const loX=a.x+t.w/2,hiX=a.x+a.width-t.w/2,loY=a.y+t.h/2,hiY=a.y+a.height-t.h/2;
 const clamp=(v,lo,hi)=>Math.min(Math.max(v,lo),Math.max(lo,hi));
 // Keep enough headroom for the pet window when it lies above the bed center.
 const safeY=Math.min(hiY,Math.max(loY,a.y+p.h*(.5+profile(p.id).bed)));
 return {x:clamp(x,loX,hiX),y:clamp(y,safeY,hiY)};
}
function bedPoseTarget(p,t,a){
 const clamp=(v,lo,hi)=>Math.min(Math.max(v,lo),Math.max(lo,hi));
 return {x:clamp(t.x,a.x+p.w/2,a.x+a.width-p.w/2),y:clamp(t.y-p.h*profile(p.id).bed,a.y+p.h/2,a.y+a.height-p.h/2)};
}
// A greeting owns both fixed destinations; neither animal chases a moving target.
function socialTargets(a,b,area){
 const A=center(a),B=center(b),left=A.x<B.x||(A.x===B.x&&a.id.localeCompare(b.id)<0)?a:b,right=left===a?b:a;
 const gap=Math.max(spacing(a,b)+12,(a.w+b.w)*.41),lo=area.x+left.w/2,hi=area.x+area.width-right.w/2-gap;
 const minY=area.y+Math.max(a.h,b.h)/2,maxY=area.y+area.height-Math.max(a.h,b.h)/2;
 if(hi<lo||maxY<minY)return null;
 const x=Math.max(lo,Math.min(hi,(A.x+B.x-gap)/2)),y=Math.max(minY,Math.min(maxY,(A.y+B.y)/2));
 return {[left.id]:{x,y},[right.id]:{x:x+gap,y}};
}
function restVisitTarget(p,q,a){
 const P=center(p),Q=center(q),gap=Math.max(spacing(p,q)+12,(p.w+q.w)*.41),left=a.x+p.w/2,right=a.x+a.width-p.w/2;
 const options=[Q.x-gap,Q.x+gap].filter(x=>x>=left&&x<=right).sort((x,y)=>Math.abs(P.x-x)-Math.abs(P.x-y));
 if(!options.length)return null;
 return {x:options[0],y:Math.max(a.y+p.h/2,Math.min(a.y+a.height-p.h/2,Q.y))};
}
module.exports={bedPosition,bedPoseTarget,socialTargets,restVisitTarget,PROFILES,profile,HOP,hopAdvance,selectParticipants,center,distance,nearest,nextTurn,spacing,avoid,waitingTarget};
