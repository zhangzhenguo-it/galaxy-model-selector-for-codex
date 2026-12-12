// The two views share one native anchor, placement policy, and selection gesture.
export function createModelOrbit(panel, nav, list, listen, switchFamily, dismiss, scene) {
  const stage=panel.querySelector('.galaxy-ms-stage');
  const view=scene || createOrbitPaths(panel,list,listen);
  const resize=new ResizeObserver(place);
  let lastBounds='',drag=null,suppressClick=false,pane=null,composer=null,header=null,trigger=null;
  function place(){
    if(!panel.isConnected || !trigger)return;
    const t=trigger.getBoundingClientRect();
    if(!t.width || !t.height){dismiss();return;}
    const c=composer?.getBoundingClientRect()||t,r=pane?.getBoundingClientRect();
    const hasPane=r && r.width>0 && r.height>0;
    const left=Math.max(0,hasPane?r.left:0),right=Math.min(innerWidth,hasPane?r.right:innerWidth);
    const h=header?.getBoundingClientRect();
    const top=Math.max(0,hasPane?r.top:0,h && h.right>left && h.left<right && h.height && h.bottom<=c.top ? h.bottom:0);
    const bottom=Math.min(innerHeight,hasPane?r.bottom:innerHeight);
    const above=Math.min(c.top,bottom)-top,below=bottom-Math.max(top,c.bottom);
    let y=top,height=above;
    if(above<250 && below>above){y=Math.max(top,c.bottom);height=below;}
    // A home composer may be the only sized element in the active page.
    if(height<110){if(c.top>=innerHeight-c.bottom){y=Math.min(top,c.top);height=c.top-y;}else{y=c.bottom;height=innerHeight-y;}}
    const width=Math.max(1,right-left);height=Math.max(1,height);
    const bounds=[left,y,width,height].join(',');
    if(bounds!==lastBounds){
      lastBounds=bounds;
      Object.assign(panel.style,{left:left+'px',top:y+'px',width:width+'px',height:height+'px'});
      panel.dataset.compact=String(width<640 || height<395);
      scene?.resize();
    }
    view.queueLinks?.();
  }
  function attach(anchor){
    trigger=anchor;
    pane=anchor.closest('[data-app-action-timeline-scroll],.thread-scroll-container') ||
         anchor.closest('[data-app-shell-active-page="true"],[data-app-shell-main-pane],main');
    composer=anchor.closest('[data-codex-composer-root],form[data-thread-find-composer][data-composer-placement]')||anchor;
    header=document.querySelector('[data-app-shell-titlebar]');
    for(const el of new Set([pane,composer,header,anchor,scene ? null : list,stage].filter(Boolean)))resize.observe(el);
    place();
    scene?.attach(pane);
  }
  function detach(){
    resize.disconnect();view.detach();lastBounds='';drag=null;suppressClick=false;trigger=pane=composer=header=null;
  }
  const candidates=()=>[...nav.children].filter(b=>!b.hidden && !b.disabled);
  function step(dir,focus,trusted){
    const choices=candidates(),i=choices.findIndex(b=>b.getAttribute('aria-pressed')==='true');
    const next=choices[(i+dir+choices.length)%choices.length];if(!next)return;
    switchFamily(next.dataset.family,trusted);if(focus)next.focus({preventScroll:true});
  }
  function navigate(e){
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();step(e.key==='ArrowRight'?1:-1,true,e.isTrusted);}
  }
  listen(nav,'keydown',navigate);
  if(scene)listen(list,'keydown',e=>{
    if(!stage.isConnected)return;
    navigate(e);
    if(e.altKey||e.ctrlKey||e.metaKey||!['ArrowDown','ArrowUp'].includes(e.key))return;
    const next=e.key==='ArrowDown' ? 'nextElementSibling' : 'previousElementSibling';
    let row=e.target.closest('button')?.[next];
    while(row?.disabled)row=row[next];
    e.preventDefault();e.stopPropagation();
    row?.focus();
  });
  listen(stage,'pointerdown',e=>{
    suppressClick=false;
    if(e.button!==0||!e.isPrimary||e.target.closest('.galaxy-ms-models'))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,trusted:e.isTrusted};
  });
  if(scene)listen(stage,'pointermove',e=>{
    if(!drag || drag.id!==e.pointerId)return;
    const dx=e.clientX-drag.x;
    if(!drag.moved && Math.abs(dx)>5 && Math.abs(dx)>Math.abs(e.clientY-drag.y)){
      drag.moved=true;
      if(e.isTrusted && !stage.hasPointerCapture(e.pointerId))stage.setPointerCapture(e.pointerId);
    }
    if(drag.moved)scene.pan(dx);
  });
  listen(stage,'pointerup',e=>{
    const start=drag;if(!start||e.pointerId!==start.id)return;
    drag=null;
    if(start.moved){scene.pan(0);suppressClick=true;}
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)*1.3){
      suppressClick=true;
      step(dx<0?1:-1,false,start.trusted && e.isTrusted);
    }
  });
  const cancelDrag=()=>{if(drag?.moved)scene.pan(0);drag=null;};
  listen(stage,'pointercancel',cancelDrag);
  if(scene){
    listen(stage,'lostpointercapture',e=>{if(e.target===stage)cancelDrag();});
    listen(stage,'pointerleave',()=>{if(!drag?.moved)drag=null;});
  }
  listen(stage,'click',e=>{
    if(!suppressClick)return;
    suppressClick=false;
    if(e.detail || !e.target.closest('button')){e.preventDefault();e.stopPropagation();}
  },true);
  return {attach,detach,place,queueLinks:view.queueLinks || (()=>{}),layoutFamilies:view.layoutFamilies};
}
