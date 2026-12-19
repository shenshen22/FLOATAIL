'use strict';
const clamp = (v, lo, hi) => Math.min(Math.max(v,lo),Math.max(lo,hi));
function constrain(x,y,area,w,h) {
  return {x:Math.round(clamp(x,area.x,area.x+area.width-w)),y:Math.round(clamp(y,area.y,area.y+area.height-h))};
}
function step(x,y,vx,vy,area,w,h,dt) {
  const nx=x+vx*dt,ny=y+vy*dt;
  const bx=clamp(nx,area.x,area.x+area.width-w),by=clamp(ny,area.y,area.y+area.height-h);
  return {x:bx,y:by,vx:nx!==bx?-vx:vx,vy:ny!==by?-vy:vy};
}
function hitTest(cursor,bounds) {
  // Elliptical approximation to the temporary pet silhouette, not pixel-perfect.
  const x=(cursor.x-bounds.x)/bounds.width, y=(cursor.y-bounds.y)/bounds.height;
  return ((x-.5)/.39)**2+((y-.59)/.39)**2<=1;
}
module.exports={constrain,step,hitTest};
