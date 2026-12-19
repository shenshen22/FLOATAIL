'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),D=require('./display-geometry'),{advanceBall}=require('./toys');
test('all DPI and resolutions retain base size, clamp entire rectangle and respect negative origin',()=>{
 for(const [x,y,width,height] of [[0,0,1366,768],[0,0,1920,1080],[-2560,-1440,2560,1440],[0,0,3840,2160],[0,0,90,40]])for(const scaleFactor of [1,1.25,1.5,1.75,2,2.5]){
  const d={scaleFactor,workArea:{x,y,width:Math.floor(width/scaleFactor),height:Math.floor(height/scaleFactor)}},a=D.workArea(d);
  for(const [w,h] of [[156,144],[234,216],[58,58],[386,189],[76,76]]){
   const len=D.fit(w,h,a);
   for(const [xx,yy] of [[-1e5,-1e5],[1e5,1e5],[NaN,Infinity],[x+width/2,y+height/2]]){
    const b=D.rect(xx,yy,w,h,a);assert(b.x>=x&&b.y>=y&&b.x+b.width<=x+d.workArea.width&&b.y+b.height<=y+d.workArea.height);assert.equal(b.width,len.w);assert.equal(b.height,len.h);
   }
  }
 }
});
test('10,000 moves: native rounding or injected size growth cannot accumulate',()=>{
 const a=D.workArea({scaleFactor:1.5,workArea:{x:0,y:0,width:910,height:480}});
 let b={x:0,y:0,width:156,height:144},count=0;
 const win={getBounds:()=>({...b}),setBounds:t=>{count++;b={...t,width:t.width+1,height:t.height+1};}};
 for(let i=0;i<10000;i++){if(i%17===0)b.width+=20;const r=D.rect(i%1000,i%700,156,144,a);D.apply(win,r);assert(b.width<=157&&b.height<=145);assert(b.x+b.width<=910&&b.y+b.height<=480);}
 const r=D.rect(10,10,156,144,a);D.apply(win,r);const before=count;for(let i=0;i<100;i++)D.apply(win,r);assert.equal(count,before);
});
test('ball remains in bounds over 10,000 frames and resolution changes',()=>{
 let t={x:500,y:300,w:58,h:58,vx:850,vy:-650};
 for(let i=0;i<10000;i++){const a=D.workArea({scaleFactor:i%2?1.25:2,workArea:{x:-900,y:-40,width:i%2?1092:683,height:i%2?580:364}});if(i%23===0){t.vx=850;t.vy=-750;}const n=advanceBall(t,.09,a);Object.assign(t,n);assert(t.x-t.w/2>=a.x&&t.x+t.w/2<=a.x+a.width&&t.y-t.h/2>=a.y&&t.y+t.h/2<=a.y+a.height);}
});
