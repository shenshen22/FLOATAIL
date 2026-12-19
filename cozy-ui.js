'use strict';
(()=>{const g=id=>document.getElementById(id),guide=g('cozy-guide'),key='floatail.cozy.guide.dismissed.v1';
let dismissed=false;try{dismissed=localStorage.getItem(key)==='yes';}catch{}guide.hidden=dismissed;
g('guide-open').onclick=()=>{show('home');guide.hidden=false;guide.scrollIntoView({block:'nearest'});};
g('guide-close').onclick=()=>{guide.hidden=true;try{localStorage.setItem(key,'yes');}catch{}};
g('live-stop').onclick=async()=>{const b=g('live-stop');b.disabled=true;try{await act({type:'stopChase'});await act({type:'wellnessStop'});await act({type:'soundPlay',value:false});}finally{b.disabled=false;}};
function text(id,t){const n=g(id);if(n.textContent!==t)n.textContent=t;}
window.renderCozy=(d)=>{const s=Cozy.scene(d);text('live-activity',s.activity);text('live-time',s.time);text('live-sound',s.sound);g('live-stop').hidden=!s.stopping;};
if(data)window.renderCozy(data);
})();
