// The model list, native callbacks and focusable family buttons are the same in
// both views. Only the scenery is drawn in WebGL, never the click targets.
export function createModelScene(panel, nav, list, listen, requestMap, requestArtwork) {
  const stage=nav.parentElement, controls=panel.querySelector('.galaxy-ms-controls');
  const layout=document.createElement('div');
  layout.className='galaxy-ms-layout';
  layout.innerHTML=`<div class="galaxy-ms-inspector">
    <div class="galaxy-ms-heading"><strong></strong><span></span></div></div>`;
  const inspector=layout.firstElementChild, heading=inspector.firstElementChild;
  layout.prepend(stage);
  inspector.append(list,controls);
  panel.append(layout);
  const sky=panel.querySelector('.galaxy-ms-star-field');
  sky.innerHTML=`<canvas></canvas>`;
  const canvas=sky.firstElementChild;
  const viewport=document.createElement('div');
  viewport.className='galaxy-ms-viewport';
  viewport.setAttribute('aria-hidden','true');
  const posters=new Map();
  for(const b of nav.children){
    const icon=b.firstElementChild.cloneNode(false);
    icon.hidden=true;
    posters.set(b.dataset.family,icon);
    viewport.append(icon);
  }
  stage.prepend(viewport);
  const mark=document.createElement('div');
  mark.className='galaxy-ms-mark';
  mark.setAttribute('aria-hidden','true');
  mark.innerHTML=`<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.4">
    <circle cx="16" cy="16" r="9.4"/>
    <ellipse cx="16" cy="16" rx="16.6" ry="4.7" transform="rotate(-34 16 16)"/>
    <circle cx="9" cy="7" r="1.65" fill="currentColor" stroke="none"/>
    <path d="M24 1v6m-3-3h6" stroke-linecap="round"/></svg><span></span>`;
  panel.append(mark);
  const symbol=(target,shape)=>{
    target.insertAdjacentHTML('beforeend',`<svg aria-hidden="true" viewBox="0 0 24 24"
      fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">${shape}</svg>`);
  };
  symbol(controls.querySelector('[data-speed]'),'<path d="M13.8 2 4 13.3h6.9L9.7 22 20 10.1h-7.1z"/>');
  symbol(controls.querySelector('.galaxy-ms-effort'),'<path d="m12 2 9 5-9 5-9-5zM3 12l9 5 9-5M3 17l9 5 9-5"/>');
  const close=panel.querySelector('.galaxy-ms-close');
  close.textContent='';
  symbol(close,'<path d="m6 6 12 12M6 18 18 6"/>');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const materials={Sol:'sol',Terra:'terra-material',Luna:'luna-material'};
  const requested=new Map(),surfaces={};
  const colors={Sol:[1,.39,.10],Astra:[.55,.42,1],Terra:[.13,.63,1],Luna:[.63,.75,1],Other:[.86,.35,1]};
  const buttons=[...nav.children];
  const clamp=x=>Math.max(-1,Math.min(1,x));
  let family='', attached=false, unavailable=false, renderer=null;
  let frame=0, dirty=false, geometry=null, transition=null, intro=0, time=0, last=0, settle=0;
  let x=0,y=0,pan=0,targetX=0,targetY=0,targetPan=0;
  let pane=null,day=false;
  const scheme=matchMedia('(prefers-color-scheme: dark)');
  const themeChanges=new MutationObserver(syncTheme);
  const themeHosts=new Set();
  listen(scheme,'change',syncTheme);
  function luminance(color){
    const match=color.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/);
    if(!match)return null;
    const linear=v=>v<=.04045 ? v/12.92 : ((v+.055)/1.055)**2.4;
    return .2126*linear(match[1]/255)+.7152*linear(match[2]/255)+.0722*linear(match[3]/255);
  }
  function transitionEnded(event){
    if(event.target===event.currentTarget && (event.propertyName==='background-color' || event.propertyName==='color'))syncTheme();
  }
  function unwatchTheme(){
    themeChanges.disconnect();
    for(const host of themeHosts)host.removeEventListener('transitionend',transitionEnded);
    themeHosts.clear();
  }
  function syncTheme(){
    if(!attached)return;
    // The timeline is transparent in Codex. Resolve the surface underneath it
    // only on open and theme changes, never during pointer movement or a draw.
    const root=document.documentElement;
    let surface=pane || document.body,background='';
    for(;surface;surface=surface.parentElement){
      const color=getComputedStyle(surface).backgroundColor;
      if(color && color!=='transparent' && !color.startsWith('rgba(') && !color.includes(' / ')){
        background=color;break;
      }
    }
    const style=getComputedStyle(pane || root);
    const dark=style.colorScheme==='dark' || (style.colorScheme!=='light' && root.dataset.theme!=='light' &&
      (root.matches('[data-theme="dark"],.dark,.dark-mode,.electron-dark') || scheme.matches));
    const paper=luminance(background),text=luminance(style.color);
    const light=paper==null ? !dark : paper>.18;
    // A custom pane can override just the paper while its inherited text
    // still belongs to the previous theme.
    const contrast=paper==null || text==null ? 0 : (Math.max(paper,text)+.05)/(Math.min(paper,text)+.05);
    const ink=contrast>=4.5 ? style.color : (light?'#101114':'#fafbff');
    if(!background)background='var(--color-token-main-surface-primary,'+(light?'#fff':'#1c1c1c')+')';
    if(panel.style.getPropertyValue('--chat')!==background)panel.style.setProperty('--chat',background);
    if(panel.style.getPropertyValue('--ink')!==ink)panel.style.setProperty('--ink',ink);
    if(day!==light){
      day=light;panel.toggleAttribute('data-day',day);schedule();
    }
    if(themeHosts.size && (!surface || themeHosts.has(surface)))return;
    unwatchTheme();
    for(const el of [root,document.body,pane,pane?.closest('main'),surface]){
      if(!el || themeHosts.has(el))continue;
      themeHosts.add(el);
      themeChanges.observe(el,{attributes:true,attributeFilter:['data-theme','class','style']});
      el.addEventListener('transitionend',transitionEnded);
    }
  }
  const resize=new ResizeObserver(measure);
  function measure(){
    if(!attached)return;
    const rect=panel.getBoundingClientRect(),view=viewport.getBoundingClientRect();
    const width=rect.width,height=rect.height;
    const radius=Math.min(view.width*.30,view.height*.377,338);
    geometry={width,height,radius,left:rect.left,top:rect.top,cx:view.left-rect.left+view.width*.5,cy:rect.bottom-view.top-view.height*.5};
    if(radius<1){
      geometry=null;
      cancelAnimationFrame(frame);frame=0;
      renderer?.clear();
      delete sky.dataset.ready;
      delete sky.dataset.sky;
      return;
    }
    schedule();
  }
  function requestSurface(){
    const key=materials[family];
    if(key && !surfaces[family] && !requested.has(key)){
      requested.set(key,family);requestMap(key);
    }
  }
  function fallback(){
    unavailable=true;
    cancelAnimationFrame(frame);frame=0;
    delete sky.dataset.ready;
    delete sky.dataset.sky;
    renderer?.dispose();renderer=null;
    if(attached)requestArtwork();
  }
  listen(canvas,'webglcontextlost',fallback);
  function schedule(){
    if(!attached || unavailable || document.hidden || !geometry?.radius)return;
    dirty=true;
    if(!frame)frame=requestAnimationFrame(paint);
  }
  function paint(now){
    frame=0;
    if(!attached || document.hidden || !geometry?.radius || unavailable)return;
    if(!Number.isFinite(now))now=performance.now();
    const reducedMotion=reduced.matches;
    const distance=Math.abs(x-targetX)+Math.abs(y-targetY)+Math.abs(pan-targetPan);
    const moving=transition || intro || distance>.002;
    const elapsed=now-last;
    if(!dirty && elapsed<(moving ? 15 : 1000/24-1)){
      frame=requestAnimationFrame(paint);return;
    }
    dirty=false;
    const dt=Math.min(Math.max(0,elapsed),50);
    last=now;
    const mix=reducedMotion || distance<.002 ? 1 : 1-Math.exp(-dt/82);
    x+=(targetX-x)*mix;y+=(targetY-y)*mix;pan+=(targetPan-pan)*mix;
    if(!reducedMotion)time+=dt*.001;
    const progress=transition && !reducedMotion ? Math.max(0,Math.min(1,(now-transition.start)/490)) : 1;
    if(progress>=1)transition=null;
    const entering=intro && !reducedMotion ? Math.max(0,1-(now-intro)/890)**3 : 0;
    if(!entering)intro=0;
    try{
      if(!renderer){
        renderer=createGalaxyRenderer(canvas,schedule,fallback);
        if(!renderer){fallback();return;}
      }
      // Only the three spherical bodies need an image. The two star systems
      // are fully procedural and need no textures from the portrait bundle.
      requestSurface();
      const ready=renderer.paint(geometry,surfaces,family,colors,transition,progress,{x,y,pan,time,entering,day});
      if(!renderer || ready===null)return;
      if(!sky.hasAttribute('data-sky'))sky.setAttribute('data-sky','');
      if(ready!==sky.hasAttribute('data-ready'))sky.toggleAttribute('data-ready',ready);
    }catch{fallback();return;}
    // Bounded motion. Once the scene settles, only input, a newly decoded texture,
    // a resize or a visibility change can request a frame.
    if(!frame && !reducedMotion && (moving || now<settle))frame=requestAnimationFrame(paint);
  }
  function layoutFamilies(visible,next){
    const lead=visible.findIndex(b=>b.dataset.family===next);
    visible.forEach((b,i)=>{
      const slot=String((i-lead+visible.length)%visible.length);
      if(b.dataset.slot!==slot)b.dataset.slot=slot;
    });
    const label=visible[lead]?.lastElementChild.textContent || next;
    if(heading.firstElementChild.textContent!==label)heading.firstElementChild.textContent=label;
    if(family===next)return;
    const old=visible.findIndex(b=>b.dataset.family===family);
    if(attached && !reduced.matches && old>=0 && renderer){
      const delta=lead-old;
      const dir=Math.abs(delta)>visible.length/2 ? -Math.sign(delta) : Math.sign(delta);
      const start=performance.now();
      const from=transition && start-transition.start<200 ? transition.from : family;
      transition=from===next ? null : {from,start,dir};
      settle=start+3600;
    }
    if(family)posters.get(family).hidden=true;
    family=next;
    posters.get(family).hidden=false;
    schedule();
  }
  function track(event){
    if(reduced.matches || unavailable || !geometry || event.pointerType==='touch')return;
    const {cx,cy,radius,height,left,top}=geometry;
    if(!radius)return;
    targetX=clamp((event.clientX-left-cx)/(radius*1.7));
    targetY=clamp((height-event.clientY+top-cy)/(radius*1.45));
    settle=performance.now()+1600;
    schedule();
  }
  listen(stage,'pointermove',track);
  listen(stage,'pointerleave',()=>{targetX=targetY=0;schedule();});
  listen(reduced,'change',()=>{
    targetX=targetY=targetPan=0;transition=null;intro=settle=0;schedule();
  });
  listen(document,'visibilitychange',()=>{
    if(!attached)return;
    cancelAnimationFrame(frame);frame=0;
    transition=null;intro=settle=0;last=performance.now();
    if(!document.hidden)measure();
  });
  function detach(){
    attached=false;
    unwatchTheme();pane=null;
    resize.disconnect();cancelAnimationFrame(frame);frame=0;
    delete sky.dataset.ready;delete sky.dataset.sky;delete stage.dataset.panning;
    geometry=transition=null;intro=settle=last=time=0;
    x=y=pan=targetX=targetY=targetPan=0;
    renderer?.clear();
  }
  return {
    layoutFamilies,
    localize(copy){
      mark.lastElementChild.textContent=copy.galaxy;
      heading.lastElementChild.textContent=copy.models;
      nav.setAttribute('aria-description',copy.navigate);
    },
    attach(chatPane){
      if(!panel.isConnected)return;
      attached=true;pane=chatPane;syncTheme();
      if(unavailable)requestArtwork();
      last=performance.now();
      if(!reduced.matches){intro=last;settle=last+4400;}
      resize.observe(viewport);
      measure();
      const selected=list.querySelector('[aria-pressed=true]');
      if(selected && list.scrollHeight>list.clientHeight){
        const row=selected.getBoundingClientRect(),box=list.getBoundingClientRect();
        if(row.top<box.top || row.bottom>box.bottom)list.scrollTop+=row.top-box.top-4;
      }
    },
    resize:measure,
    pan(dx){
      stage.toggleAttribute('data-panning',dx!==0);
      if(reduced.matches || !geometry?.radius)return;
      targetPan=clamp(dx/Math.max(90,geometry.radius));schedule();
    },
    setArtwork(images){
      for(const [name,poster] of posters)poster.style.backgroundImage='url("'+images[name.toLowerCase()]+'")';
    },
    setMap(key,uri){
      const name=requested.get(key);
      if(!name)return;
      requested.delete(key);
      if(!uri?.startsWith('data:image/webp;base64,')){fallback();return;}
      surfaces[name]=uri;
      if(name===family)schedule();
    },
    check(context){
      const display=sky.hasAttribute('data-ready') ? canvas : posters.get(family);
      if(!context.visible(inspector) || !context.visible(list) ||
         (context.visible(viewport) && !context.visible(display)))
        throw Error('立体星系或型号列表未挂载');
      for(const b of buttons){
        if(b.hidden || b.disabled)continue;
        const r=b.getBoundingClientRect();
        if(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('button')!==b)
          throw Error('星体入口被遮挡');
      }
    },
    detach,
    dispose(){detach();renderer?.dispose();renderer=null;requested.clear();}
  };
}
