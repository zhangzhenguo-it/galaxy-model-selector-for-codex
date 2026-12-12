// One live renderer shared by the globes and the inclined galaxy.
function createGlobeSpin(nav, listen, requestMap) {
  const portraitSide = 1254;
  const bodies = {
    // Disk bounds in the original 1254 px photographs, camera latitude,
    // projected pole angle, central longitude and seconds per display rotation.
    Sol:   {type:0, disk:[614,634,465,461], latitude:5, tilt:-7, longitude:0, period:31},
    Terra: {type:1, map:'terraMap', disk:[625,634,514,519], latitude:22, tilt:-13, longitude:-9, period:24},
    Luna:  {type:2, map:'lunaMap', disk:[623,627,499,503], latitude:4, tilt:-7, longitude:0, period:38},
    Astra: {type:3, period:32}
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const requested = new Set(), phases = new Map();
  let artwork, active, hoverReady = false, hoverTimer = 0, generation = 0, frame = 0, viewportSize = 1;
  let canvas, gpu, unavailable = false, textures = [], resident, drawnAngle = 0, hoverScale = 1;
  let textureSide = portraitSide;
  const resize = new ResizeObserver(entries => {
    const entry = entries[0];
    if (entry && entry.target === active?.firstElementChild)
      setSize(entry.contentRect.width, entry.contentRect.height);
  });

  function setSize(width, height) {
    // Both layers fit the square artwork to the shorter side of the icon.
    const side = Math.min(width, height);
    viewportSize = Math.max(1, Math.min(textureSide, Math.ceil(side * hoverScale * devicePixelRatio)));
  }

  function createRenderer() {
    canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.dataset.globeSurface = '';
    const gl = canvas.getContext('webgl2', {alpha:true, antialias:false, depth:false, stencil:false,
      premultipliedAlpha:false, powerPreference:'low-power'});
    if (!gl) return null;
    const program = gl.createProgram();
    const shaders = [];
    function compile(type, source) {
      const shader = gl.createShader(type);
      shaders.push(shader);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    compile(gl.VERTEX_SHADER, `#version 300 es
      out vec2 uv;
      void main() {
        vec2 vertex = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
        uv = vec2(vertex.x, 1.0 - vertex.y);
        gl_Position = vec4(vertex * 2.0 - 1.0, 0.0, 1.0);
      }`);
    compile(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      in vec2 uv;
      out vec4 pixel;
      uniform highp sampler2D portrait, world;
      uniform vec4 disk;
      uniform vec3 pole;
      uniform float angle, meridian;
      uniform int bodyType;
      const float PI = 3.14159265;

      vec3 portraitAt(vec2 point) {
        return texture(portrait, disk.xy + disk.zw * vec2(point.x,-point.y)).rgb;
      }
      vec3 solarSurface(vec3 p) {
        // Three overlapping projections of the inner photosphere. All coordinates
        // and weights are continuous in 3D; none stretches the hot limb across the disk.
        vec3 w = p*p; w *= w; w /= w.x+w.y+w.z;
        vec2 x = mat2(0.8,0.6,-0.6,0.8)*vec2(-p.z,p.y)*0.84 + vec2(0.06,-0.07)*p.x;
        vec2 y = mat2(0.6,-0.8,0.8,0.6)*p.xz*0.86 + vec2(-0.07,0.05)*p.y;
        vec2 z = p.xy*0.90 + vec2(-0.055,0.025)*(1.0-p.z);
        return w.x*portraitAt(x) + w.y*portraitAt(y) + w.z*portraitAt(z);
      }
      vec3 mappedSurface(vec3 view) {
        vec3 east = normalize(cross(pole,vec3(0,0,1)));
        vec3 prime = cross(east,pole);
        float lon = atan(dot(view,east), dot(view,prime)) + meridian - angle;
        float lat = asin(clamp(dot(view,pole),-1.0,1.0));
        vec2 st = vec2(0.5 + lon/(2.0*PI), 0.5 - lat/PI);
        // The dateline is one texel step across the repeat boundary. An implicit
        // derivative spanning the whole atlas would select its coarsest mipmap.
        vec2 dx=dFdx(st), dy=dFdy(st);
        dx.x -= round(dx.x); dy.x -= round(dy.x);
        vec3 c=textureGrad(world,st,dx,dy).rgb;
        // Match the back to the original portrait's palette. The lunar far side
        // has fewer dark maria, so anchor its own median to the portrait midpoint.
        if(bodyType==2) return max(vec3(0),pow(c,vec3(1.37))*1.45-vec3(.180,.186,.188));
        return max(vec3(0),pow(c,vec3(.77,.86,.67))*vec3(1.124,.947,1.311)+vec3(-.109,.078,-.145));
      }
      float light(vec3 p) {
        return bodyType==0 ? 1.0 : .76+.24*max(dot(p,vec3(-.48,.37,.795)),0.0);
      }
      vec4 galaxySurface() {
        // Deproject the photographed ellipse into its own plane, turn it, then
        // project back. The axis stays fixed while star clouds orbit the nucleus.
        const vec2 major = normalize(vec2(0.9001,-0.4357));
        const vec2 minor = vec2(-major.y,major.x);
        const float flattening = 0.284;
        vec2 offset = uv - 0.5;
        vec2 plane = vec2(dot(offset,major),dot(offset,minor)/flattening);
        float c = cos(angle), s = sin(angle);
        vec2 from = mat2(c,-s,s,c)*plane;
        vec2 source = 0.5 + major*from.x + minor*(from.y*flattening);
        vec4 stars = texture(portrait,source);
        // Transfer the broad lighting of the near-side dust to the turning
        // clouds. At quarter turn the foreshortened texture alone would drag
        // the dust lane across the nucleus and stretch bright stars into lines.
        vec4 rest = texture(portrait,uv);
        vec4 fromHaze = textureLod(portrait,source,4.0);
        vec4 hereHaze = textureLod(portrait,uv,4.0);
        float inclination = abs(s);
        vec3 gain = clamp((hereHaze.rgb+0.05)/(fromHaze.rgb+0.05),0.3,3.0);
        stars.rgb *= mix(vec3(1.0),gain,0.82*inclination);
        float core = 1.0-smoothstep(0.025,0.19,length(plane));
        float lane = (1.0-smoothstep(0.0,0.085,abs(plane.y)))
                   * (1.0-smoothstep(0.08,0.34,abs(plane.x)));
        vec4 color = mix(stars,rest,max(max(core,lane),0.22*inclination));
        return vec4(color.rgb/max(color.a,0.0001),color.a);
      }
      void main() {
        if(bodyType==3){pixel=galaxySurface();return;}
        vec2 xy=(uv-disk.xy)/disk.zw*vec2(1.0,-1.0);
        float rr=dot(xy,xy);
        if(rr>=1.0){pixel=vec4(0);return;}
        vec3 view=vec3(xy,sqrt(1.0-rr));
        float c=cos(angle),s=sin(angle);
        vec3 p=view*c-cross(pole,view)*s+pole*dot(pole,view)*(1.0-c);
        // At rest p == view, so every visible point uses its original source texel
        // with a light ratio of one. Retreat from grazing samples as the limb
        // turns into view; the photographed rim must never stretch across the disk.
        float boundary=min(.48,view.z);
        float front=smoothstep(.30*boundary,boundary,p.z);
        vec3 color=portraitAt(p.xy)*(light(view)/light(p));
        if(front<1.0){
          vec3 back=bodyType==0 ? solarSurface(p) : mappedSurface(view)*light(view);
          color=mix(back,color,front);
        }
        pixel=vec4(color,1.0-smoothstep(0.968,1.0,rr));
      }`);
    gl.linkProgram(program);
    for (const shader of shaders) gl.deleteShader(shader);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return null;
    }
    gl.useProgram(program);
    const u = {};
    for (const name of ['portrait','world','angle','meridian','disk','pole','bodyType']) {
      u[name] = gl.getUniformLocation(program,name);
    }
    gl.uniform1i(u.portrait,0);gl.uniform1i(u.world,1);
    listen(canvas, 'webglcontextlost', () => { unavailable = true; stop(false); canvas.remove(); });
    const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');
    const diskFilter = anisotropy ? Math.min(8,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)) : 1;
    return {gl,program,u,anisotropy,diskFilter};
  }

  function clearTexture() {
    for(const texture of textures) gpu.gl.deleteTexture(texture);
    textures=[];
    resident = null;
  }

  async function decode(uri) {
    const image = new Image();
    image.src = uri;
    await image.decode();
    return image;
  }

  function upload(image, unit, wraps) {
    const {gl} = gpu;
    const texture=gl.createTexture();textures.push(texture);
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wraps ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    gl.generateMipmap(gl.TEXTURE_2D);
    return texture;
  }

  function drawAt(size, angle) {
    const {gl,u}=gpu;
    if (canvas.width!==size || canvas.height!==size) {
      canvas.width=canvas.height=size;
      gl.viewport(0,0,size,size);
    }
    gl.uniform1f(u.angle,angle);
    gl.drawArrays(gl.TRIANGLES,0,3);
  }

  // A paused satellite may become the foreground or move to a Retina display
  // without any further hover. Render its pose from the textures once at source
  // resolution; scaling the satellite's last frame cannot recover its detail.
  function freezePose() {
    if (!canvas.parentNode || !resident || gpu.gl.isContextLost()) return;
    drawAt(textureSide,drawnAngle);
    const still=document.createElement('canvas');
    still.setAttribute('aria-hidden','true');
    still.dataset.globeSurface='';still.dataset.globeFrozen='';
    still.width=still.height=textureSide;
    const ctx=still.getContext('2d');
    if(!ctx)return; // The live canvas already holds the sharp frame.
    ctx.drawImage(canvas,0,0);
    canvas.replaceWith(still);
    canvas.width=canvas.height=1;
  }

  async function begin(button) {
    const token = ++generation;
    const family = button.dataset.family, key = family.toLowerCase();
    const body = bodies[family], icon = button.firstElementChild;
    if (!artwork?.[key]) return;
    if (body.map && !artwork[body.map]) {
      if (requestMap && !requested.has(key)) {
        requested.add(key);
        requestMap(key);
      }
      return;
    }
    try {
      if (!gpu && !(gpu = createRenderer())) { unavailable = true; return; }
      const {gl,u} = gpu;
      if (resident !== family) {
        const [face,map] = await Promise.all([decode(artwork[key]),
          body.map ? decode(artwork[body.map]) : null]);
        if (token !== generation) return;
        clearTexture();
        textureSide = Math.max(portraitSide,face.naturalWidth);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,family==='Astra');
        const photo=upload(face,0,false);
        // At quarter turn the inclined disk samples a long, narrow footprint.
        if (family==='Astra' && gpu.anisotropy)
          gl.texParameterf(gl.TEXTURE_2D,gpu.anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,gpu.diskFilter);
        if(map)upload(map,1,true);
        else {gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,photo);}
        resident = family;
      }
      gl.uniform1i(u.bodyType,body.type);
      if (body.disk) {
        const rad = Math.PI/180, lat = body.latitude*rad, tilt = body.tilt*rad;
        gl.uniform3f(u.pole,Math.sin(tilt)*Math.cos(lat),Math.cos(tilt)*Math.cos(lat),Math.sin(lat));
        gl.uniform4fv(u.disk,body.disk.map(v=>v/portraitSide));
        gl.uniform1f(u.meridian,body.longitude*rad);
      }
      hoverScale = parseFloat(getComputedStyle(icon).getPropertyValue('--galaxy-ms-hover-scale')) || 1;
      setSize(icon.clientWidth, icon.clientHeight);
      resize.observe(icon);
      const start = performance.now(), origin=phases.get(family) || 0;
      let last = -Infinity;
      function paint(now) {
        if (token !== generation) return;
        if (now - last >= 1000/30 - 1) {
          drawnAngle=(origin+(now-start)*2*Math.PI/(1000*body.period))%(2*Math.PI);
          drawAt(viewportSize,drawnAngle);
          last = now;
        }
        frame = requestAnimationFrame(paint);
      }
      paint(start);
      canvas.removeAttribute('data-globe-frozen');
      canvas.setAttribute('data-turning','');
      const still=icon.querySelector('canvas[data-globe-frozen]');
      if(still && still!==canvas){
        still.replaceWith(canvas);
        still.width=still.height=1;
      }
      else if(canvas.parentNode!==icon)icon.append(canvas);
    } catch {
      if (token === generation) stop();
    }
  }

  function stop(keepPose=true) {
    generation++;
    clearTimeout(hoverTimer);
    hoverTimer = 0;
    hoverReady = false;
    active = null;
    cancelAnimationFrame(frame);
    frame = 0;
    resize.disconnect();
    if(canvas?.hasAttribute('data-turning')){
      phases.set(resident,drawnAngle);
      canvas.setAttribute('data-globe-frozen','');
      canvas.removeAttribute('data-turning');
      if(keepPose)freezePose();
    }
  }

  function enter(button) {
    if (button === active) return;
    stop();
    if (!button || button.disabled || !bodies[button.dataset.family] || reduced.matches || document.hidden || unavailable) return;
    active = button;
    // Moving stars can pass under a stationary mouse. Keep the HD still until
    // the pointer settles, then start only the surface it actually rests on.
    const token = generation;
    hoverTimer = setTimeout(async () => {
      hoverTimer = 0;
      const moves = button.getAnimations().filter(a => ['left','top','width','height'].includes(a.transitionProperty));
      if (moves.length) await Promise.allSettled(moves.map(a => a.finished));
      if (token !== generation || active !== button) return;
      hoverReady = true;
      if (artwork) void begin(button);
    }, 110);
  }
  const buttonAt = target => target instanceof Element ? target.closest('button[data-family]') : null;
  listen(nav,'pointerover',event => { if (event.pointerType !== 'touch') enter(buttonAt(event.target)); });
  listen(nav,'pointerout',event => { if (buttonAt(event.relatedTarget) !== active) stop(); });
  listen(nav,'pointercancel',stop);
  listen(reduced,'change',() => { if (reduced.matches) stop(); });
  listen(document,'visibilitychange',() => { if (document.hidden) stop(); });

  function detach() {
    stop(false);
    canvas?.remove();
    for(const still of nav.querySelectorAll('canvas[data-globe-frozen]')){still.remove();still.width=still.height=1;}
    phases.clear();clearTexture();
    if (canvas && canvas.width !== 1) canvas.width = canvas.height = 1;
  }
  return {
    orbitChanged() { const b = active; if (b) { stop(); enter(b); } },
    setArtwork(images) { artwork = images; if (active && hoverReady) void begin(active); },
    setMap(key, uri) {
      if (!artwork || !requested.delete(key) || !uri?.startsWith('data:image/webp;base64,')) return;
      artwork[key+'Map'] = uri;
      if (hoverReady && active?.dataset.family.toLowerCase() === key) void begin(active);
    },
    detach,
    dispose() {
      detach();
      artwork = null;
      if (gpu) {
        gpu.gl.deleteProgram(gpu.program);
        gpu.gl.getExtension('WEBGL_lose_context')?.loseContext();
      }
      gpu = null;
    }
  };
}

export {createGlobeSpin};
