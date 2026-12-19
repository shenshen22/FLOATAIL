'use strict';
// Electron uses device-independent pixels (DIP) for display work areas, cursor
// and window bounds. Never feed a measured native window size back as a target.
const finite=(v,f)=>Number.isFinite(v)?v:f;
const clamp=(v,l,h)=>Math.min(Math.max(finite(v,l),l),Math.max(l,h));
function workArea(display){
 const a=display.workArea;
 // Allow a few DIP for fractional-DPI native frame rounding, without
 // changing the normal 100% layout.
 const pad=Math.max(0,Math.min(display.scaleFactor>1?4:0,Math.floor((Math.min(a.width,a.height)-1)/2)));
 return {x:Math.ceil(a.x+pad),y:Math.ceil(a.y+pad),width:Math.max(1,Math.floor(a.width-2*pad)),height:Math.max(1,Math.floor(a.height-2*pad))};
}
function fit(w,h,a){
 w=Math.max(1,finite(w,1));h=Math.max(1,finite(h,1));
 const k=Math.min(1,a.width/w,a.height/h);
 return {w:Math.max(1,Math.floor(w*k)),h:Math.max(1,Math.floor(h*k))};
}
function rect(x,y,w,h,a){
 const size=fit(w,h,a);
 return {x:Math.round(clamp(x,a.x,a.x+a.width-size.w)),y:Math.round(clamp(y,a.y,a.y+a.height-size.h)),width:size.w,height:size.h};
}
function apply(win,target,force=false){
 const b=win.getBounds();
 // Avoid repeating native calls on tiny Windows rounding differences.
 // Every move, including corrections, supplies the intended size explicitly.
 const prior=win._floatailTarget;
 const same=prior&&Object.keys(target).every(k=>prior[k]===target[k]);
 const drift=Object.keys(target).some(k=>Math.abs(b[k]-target[k])>2||!Number.isFinite(b[k]));
 if(force||!same||drift){win.setBounds(target);win._floatailTarget={...target};return true;}
 return false;
}
module.exports={workArea,fit,rect,apply,clamp};
