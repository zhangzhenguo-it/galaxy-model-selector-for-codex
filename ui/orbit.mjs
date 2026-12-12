// The paths are UI geometry. Their strokes stay in CSS pixels at every scale and DPR.
export function createOrbitPaths(panel, list, listen) {
  const stage=panel.querySelector('.galaxy-ms-stage');
  const svgNS='http://www.w3.org/2000/svg';
  const svg=(name,attrs,parent)=>{
    const n=document.createElementNS(svgNS,name);
    for (const [k,v] of Object.entries(attrs)) n.setAttribute(k,v);
    parent.append(n);return n;
  };
  const sky=svg('svg',{class:'galaxy-ms-orbits',viewBox:'0 0 1000 600',preserveAspectRatio:'none','aria-hidden':'true'},stage);
  const defs=svg('defs',{},sky);
  function gradient(id,stops) {
    const g=svg('linearGradient',{id,x1:'0%',y1:'80%',x2:'100%',y2:'15%'},defs);
    for (const [at,color,opacity] of stops) svg('stop',{offset:at,'stop-color':color,'stop-opacity':opacity},g);
  }
  gradient('galaxy-ms-spectral',[[0,'var(--galaxy-track)',1],[.13,'var(--galaxy-rail-near)',.95],[.42,'#a16ae8',1],[.6,'#7497f0',.95],[.83,'#af9ef8',.65],[1,'#d7a6f6',.44]]);
  gradient('galaxy-ms-sunlight',[[0,'#fff',1],[.18,'#fffaf6',1],[.4,'#fffaf6',0]]);
  gradient('galaxy-ms-return',[[0,'#9778d9',0],[.45,'#9d83da',.10],[.78,'#a593ed',.47],[1,'#cba4f5',.82]]);
  const landing=[190,414], railHandle=[-31,453], fork=[270,409.2];
  const curve='M '+landing.join(' ')+' C -16 457, -63 367, 116 314 C 320 254, 689 194, 884 178 C 1047 164, 988 81, 799 101 C 616 119, 384 194, 301 244';
  // The lit side of the orbit runs through the landing markers. The return side fades into the transcript.
  const rail='M '+landing.join(' ')+' C '+railHandle.join(' ')+', -53 367, 129 321 C 230 297, 318 288, 400 276 S 510 238, 560 228 S 681 197, 720 192 S 849 181, 884 178';
  function stroke(d,attrs,parent=sky) {
    return svg('path',{d,fill:'none','vector-effect':'non-scaling-stroke','stroke-linecap':'round',...attrs},parent);
  }
  for (const [dy,w,opacity] of [[-7,.8,.48],[-4,1.2,.65],[0,14,.055],[0,7,.13],[0,3.2,.42],[0,1.6,.94],[1,.8,1],[5,1,.64],[10,.8,.43]]) {
    stroke(rail,{transform:'translate(0 '+dy+')',stroke:'url(#galaxy-ms-spectral)','stroke-width':w,opacity});
  }
  stroke(rail,{class:'galaxy-ms-sunlight',stroke:'url(#galaxy-ms-sunlight)','stroke-width':1.15});
  for(const [dy,w,o] of [[-4,.8,.42],[0,6,.10],[0,1.6,.8],[4,.75,.48]]){
    stroke('M 884 178 C 1046 162,987 83,799 101 S 410 188,301 244',{transform:'translate(0 '+dy+')',stroke:'url(#galaxy-ms-return)','stroke-width':w,opacity:o});
  }
  // Four rear landing lights and the foreground orbit share the same elliptical projection as the rails.
  const marker=(cx,cy,rx,ry,attrs)=>svg('ellipse',{cx,cy,rx,ry,fill:'none','vector-effect':'non-scaling-stroke',...attrs},sky);
  const fullStops=[[400,276],[560,228],[720,192],[884,178]];
  const fourStops=[fullStops[0],[640,208],fullStops[3]];
  const markers=['#c990ff','#83baff','#e4d6ff','#c999ff'].map(color=>{
    const g=svg('g',{},sky);
    for(const [w,o] of [[7,.12],[3,.45],[1.15,1]])svg('ellipse',{cx:0,cy:0,rx:7.8,ry:3.5,fill:'none',
      'vector-effect':'non-scaling-stroke',stroke:color,'stroke-width':w,opacity:o},g);
    return g;
  });
  let lastCount=0,lastLead='';
  function layoutFamilies(buttons,family){
    const count=buttons.length;
    if(lastCount===count && lastLead===family)return;
    const stops=count===4 ? fourStops : fullStops;
    if(lastCount!==count)markers.forEach((g,i)=>{
      const pos=stops[i];if(pos){g.removeAttribute('display');g.setAttribute('transform','translate('+pos.join(' ')+')');}
      else g.setAttribute('display','none');
    });
    const lead=Math.max(0,buttons.findIndex(b=>b.dataset.family===family));
    buttons.forEach((b,i)=>{
      const slot=(i-lead+count)%count,[x,y]=slot?stops[slot-1]:landing;
      b.dataset.slot=String(slot);
      b.style.setProperty('--x',(x/10)+'%');b.style.setProperty('--y',(y/6)+'%');
    });
    lastCount=count;lastLead=family;
  }
  for(const [rx,ry,w,o] of [[111,20,.8,.55],[103,18,2,.2],[91,16,'var(--galaxy-ring-width,1.1px)',.85],[84,13,4,.15]]){
    marker(190,409,rx,ry,{stroke:'var(--galaxy-track)','stroke-width':w,opacity:o,transform:'rotate(-2 190 409)'});
  }
  marker(190,409,91,16,{class:'galaxy-ms-sunlight',stroke:'#fffaf6','stroke-width':1,transform:'rotate(-2 190 409)'});
  stroke(curve,{stroke:'url(#galaxy-ms-return)','stroke-width':.6,opacity:.32});
  // Separate pixel-coordinate viewport so model connectors always land on their real rows, including after scrolling.
  const links=svg('svg',{class:'galaxy-ms-links','aria-hidden':'true'},stage);
  // Extend the lit rail on its exit tangent, then turn horizontal at the
  // branch point. Use the same anchors for the fine strands and the model links.
  function stem(dy,sx=1,sy=1) {
    const [x,y]=landing,[fx,fy]=fork,dx=(fx-x)/3;
    const slope=(y-railHandle[1])/(x-railHandle[0]);
    return 'M '+x*sx+' '+(y+dy)*sy+' C '+(x+dx)*sx+' '+(y+dy+dx*slope)*sy+
      ', '+(fx-dx)*sx+' '+fy*sy+', '+fx*sx+' '+fy*sy;
  }
  const fringe=svg('svg',{width:'100%',height:'100%',viewBox:'0 0 1000 600',preserveAspectRatio:'none',visibility:'hidden'},links);
  const fade=svg('linearGradient',{id:'galaxy-ms-strand-fade',gradientUnits:'userSpaceOnUse',x1:landing[0],x2:fork[0],y1:0,y2:0},svg('defs',{},fringe));
  for(const [offset,alpha] of [[0,1],[.65,.5],[1,0]]) svg('stop',{offset,'stop-color':'var(--galaxy-track)','stop-opacity':alpha},fade);
  for(const [dy,w,opacity] of [[-7,.8,.48],[-4,1.2,.65],[1,.8,1],[5,1,.64],[10,.8,.43]])
    stroke(stem(dy),{stroke:'url(#galaxy-ms-strand-fade)','stroke-width':w,opacity},fringe);
  // A single path per layer keeps the common stem equally bright for one or eight rows.
  const halo=stroke('',{class:'galaxy-ms-wire-halo'},links),line=stroke('',{class:'galaxy-ms-wire'},links);
  const pins=Array.from({length:8},()=>svg('circle',{r:3,class:'galaxy-ms-pin',visibility:'hidden'},links));
  let frame=0;
  function paintLinks(){
    frame=0;
    if(!stage.isConnected)return;
    const s=stage.getBoundingClientRect(),box=list.getBoundingClientRect();
    const sx=s.width/1000,sy=s.height/600,x=fork[0]*sx,y=fork[1]*sy;
    let used=0,d='';
    if(panel.dataset.compact!=='true'){
      // Fixed maximum work even if a provider exposes hundreds of variants.
      let first=0,end=list.children.length;
      while(first<end){
        const mid=(first+end)>>>1,row=list.children[mid];
        if(row.offsetTop+row.offsetHeight<=list.scrollTop)first=mid+1;else end=mid;
      }
      for(let i=first;i<list.children.length && used<pins.length;i++){
        const row=list.children[i].getBoundingClientRect();
        if(row.top>=box.bottom)break;
        const cy=row.top+row.height/2;
        if(cy<box.top || cy>box.bottom)continue;
        const pin=pins[used],ex=box.left-s.left-4,ey=cy-s.top,h=ex-x;
        d+=(used++===0 ? stem(0,sx,sy) : ' M '+x+' '+y)+
          ' C '+(x+h*.44)+' '+y+', '+(x+h*.5)+' '+ey+', '+(ex-h*.12)+' '+ey+' H '+ex;
        if(pin.getAttribute('cx')!==String(ex))pin.setAttribute('cx',ex);
        if(pin.getAttribute('cy')!==String(ey))pin.setAttribute('cy',ey);
        if(pin.getAttribute('visibility')!=='visible')pin.setAttribute('visibility','visible');
      }
    }
    if(line.getAttribute('d')!==d){line.setAttribute('d',d);halo.setAttribute('d',d);}
    const visibility=used?'visible':'hidden';
    if(fringe.getAttribute('visibility')!==visibility)fringe.setAttribute('visibility',visibility);
    for(;used<pins.length;used++)if(pins[used].getAttribute('visibility')!=='hidden')pins[used].setAttribute('visibility','hidden');
  }
  function queueLinks(){if(!frame && panel.isConnected)frame=requestAnimationFrame(paintLinks);}
  listen(list,'scroll',queueLinks);
  return {queueLinks,layoutFamilies,detach(){cancelAnimationFrame(frame);frame=0;}};
}
