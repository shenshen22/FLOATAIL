// V0.2 image renderer. No dependency or network request required.
'use strict';
(() => {
  const pet = document.querySelector('#pet');
  const img = document.querySelector('#mori-image');
  const id = new URLSearchParams(location.search).get('pet') || 'mori';
  const root = 'assets/' + (/^[a-zA-Z0-9_-]{1,40}$/.test(id) ? id : 'mori') + '/';
  // Each sequence is optional. All frames must exist before it is used.
  const spec = {idle:{count:4,fps:3},walk:{count:6,fps:id==='haru'?10:id==='mochi'?9:8},sleep:{count:4,fps:2},happy:{count:3,fps:5},sit:{count:1,fps:3},stretch:{count:1,fps:3},play:{count:1,fps:3}};
  const assets = {};
  const loaded = {};
  let timer=null;let frame=0;let state = pet.dataset.state || 'idle', start = 0, current = '', ready = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function load(src) {
    return new Promise(resolve => {
      const im = new Image();
      im.onload = () => { loaded[src] = im; resolve(src); };
      im.onerror = () => resolve(null);
      im.src = src;
    });
  }
  async function loadState(key, fallback) {
    const conf = spec[key];
    const staticImage = key === 'idle' ? fallback : await load(root + key + '.png');
    const frames = await Promise.all(Array.from({length:conf.count}, (_,i) => load(root + key + '/' + String(i+1).padStart(2,'0') + '.png')));
    const complete = conf.count>1 && frames.every(Boolean) && frames.every(f => loaded[f].naturalWidth === loaded[frames[0]].naturalWidth && loaded[f].naturalHeight === loaded[frames[0]].naturalHeight);
    assets[key] = {still: staticImage || (complete ? frames[0] : fallback), frames: complete ? frames : [], fps:conf.fps};
  }
  function sendMask(src){window.petAPI.mask?.(src.slice(root.length));}
  // Static poses do not need a continuous 60 Hz JS loop. Mochi's hop
  // frames are driven by the main process, other sequences by their own FPS.
  function stopTimer(){if(timer!==null){clearTimeout(timer);timer=null;}}
  function setState(s) { if(s!==state){state=s;frame=0;start=performance.now();draw();} }
  window.moriArt = {setState,setFrame(f){if(Number.isInteger(f)&&f>=0&&f<6&&f!==frame){frame=f;if(id==='mochi'&&state==='walk')draw();}}};
  function draw() {
    stopTimer();if(!ready||document.hidden)return;
    const a = assets[state] || assets.idle;
    const useFrames = a.frames.length > 0 && !reduced.matches && state!=='drag';
    const controlled = id==='mochi'&&state==='walk';
    const elapsed=Math.max(0,performance.now()-start),interval=1000/a.fps;
    const index = useFrames ? controlled ? frame : Math.floor(elapsed/interval)%a.frames.length : 0;
    const src = useFrames ? a.frames[index] : a.still;
    pet.dataset.sequence = useFrames ? 'yes' : 'no';
    if(src && src!==current){img.src=src;current=src;sendMask(src);}
    if(useFrames&&!controlled)timer=setTimeout(draw,Math.max(8,interval-elapsed%interval));
  }
  document.addEventListener('visibilitychange',()=>{pet.dataset.visible=document.hidden?'no':'yes';if(document.hidden)stopTimer();else draw();});
  reduced.addEventListener('change',draw);
  async function init() {
    const idle = await load(root+'idle.png');
    if(!idle) return; // The original SVG stays active if the new artwork is missing.
    await Promise.all(Object.keys(spec).map(k=>loadState(k,idle)));
    ready=true;pet.dataset.visible=document.hidden?'no':'yes';start=performance.now();img.src=idle;current=idle;sendMask(idle);img.hidden=false;pet.dataset.art='mori';
    draw();
  }
  init();
})();
