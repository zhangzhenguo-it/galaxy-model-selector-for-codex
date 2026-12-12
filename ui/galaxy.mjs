// One WebGL context per open view. Positions are in CSS pixels until the final
// projection. The orbits and the planet use the same eye ray so the far arc
// disappears behind the surface even while the camera is turning.
export function createGalaxyRenderer(canvas, redraw, failed) {
  const gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
  if(!gl)return null;
  const quad=`#version 300 es
    uniform vec4 bounds;
    out vec2 uv;
    void main(){
      uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(bounds.xy+uv*bounds.zw,0.,1.);
    }`;
  const common=`#version 300 es
    precision highp float;
    in vec2 uv;
    out vec4 frag;
    uniform sampler2D grains;
    uniform vec2 screen, eye, center;
    uniform float radius, phase, scale, day;
    uniform vec3 tint;
    const float PI=3.14159265;
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    float sq(float x){return x*x;}
    float noise(vec2 p){
      vec2 f=fract(p);
      return textureLod(grains,(floor(p)+f*f*(3.-2.*f)+.5)/256.,0.).r;
    }
    float clouds(vec2 p){
      float f=0.,w=.5;
      for(int i=0;i<7;i++){
        f+=w*noise(p);
        p=mat2(1.62,1.23,-1.23,1.62)*p+vec2(4.1,-2.4);
        w*=.52;
      }
      return f;
    }
  `;
  // Precompute the expensive turbulence in a small, reusable sky atlas.
  const mist=common+`
    void main(){
      vec2 p=uv*vec2(6.,4.);
      vec2 q=vec2(clouds(p+1.3),clouds(p-9.7));
      float veil=clouds(p*1.7+q*3.1);
      float dust=clouds(p*3.2+veil*2.6+q*2.);
      float fine=clouds(p*6.5+q*4.);
      frag=vec4(veil,dust,fine,1.);
    }`;
  const background=common+`
    uniform sampler2D nebula;
    uniform float disk;
    void main(){
      vec2 p=(uv*screen-center)/radius;
      vec2 st=uv*.88+.06+eye*.012;
      vec3 fog=texture(nebula,st).rgb;
      float lane=p.y-p.x*.61+.51*(fog.x-.5);
      float strand=lane-.60*sin(p.x*.96+1.9)-.87*(fog.y-.5);
      float v=clamp(.95*fog.x+.58*fog.z-.36,0.,1.);
      float haze=exp(-.25*lane*lane)*sq(v);
      float wisps=exp(-1.5*strand*strand)*pow(max(0.,v+.48*(fog.y-.45)),3.);
      vec3 dusk=mix(vec3(.145,.25,.59),tint*.69,smoothstep(-1.55,1.3,p.y+p.x*.48+fog.z));
      vec3 sky=vec3(.012,.023,.064)+vec3(.026,.036,.067)*v;
      sky+=dusk*(.49*haze+.39*wisps)+vec3(.067,.14,.32)*haze;
      sky+=vec3(.33,.26,.35)*wisps*smoothstep(.52,.88,fog.z);
      sky+=tint*.06*exp(-.61*dot(p,p));
      // A local, irregular cloud bank gives the luminous core contrast on
      // light paper. The canvas is clear beyond the plume, including its edges.
      vec2 plane=rot(-.39)*p;
      float r=length(plane*mix(vec2(.86,1.),vec2(.75,1.42),disk));
      float depth=r+.39*(fog.x-.5)+.14*(fog.y-.5);
      float core=1.-smoothstep(.52,1.99,depth);
      float cloud=(1.-smoothstep(.68,2.9,depth))*(.25+1.25*haze+.36*wisps);
      vec2 border=min(uv,1.-uv)*screen/radius;
      float feather=smoothstep(.0,.68,border.x)*smoothstep(.0,.67,border.y);
      float density=mix(.77*core+.87*cloud,core*(.62+disk*.32)+.68*cloud,day);
      float alpha=feather*clamp(density,0.,1.)*(1.-smoothstep(1.52,2.34,p.x));
      float warmth=smoothstep(.0,.7,tint.r-tint.b);
      vec3 daylight=mix(mix(vec3(.17,.46,.97),tint,.52),vec3(1.,.45,.095),warmth);
      vec3 highKey=mix(daylight,vec3(1.),.33+.27*fog.y);
      float edge=(1.-disk*.25)*smoothstep(.25,1.83,depth);
      sky+=day*(daylight*(.085+.26*warmth)+.16*wisps);
      sky=mix(sky,highKey,day*edge*(.88-.47*haze));
      sky+=day*warmth*vec3(.56,.095,.0)*exp(-sq((r-1.03)*2.));
      sky+=.012*(textureLod(grains,gl_FragCoord.xy/256.,0.).r-.5);
      frag=vec4(sky*alpha,alpha);
    }`;
  const bodies=common+`
    uniform sampler2D surfaceMap;
    uniform int kind;
    uniform float visibility,turn;
    const float camera=5.5;
    const vec3 origin=vec3(0,0,camera);
    // Roll off the brightest highlights without washing out the night side.
    vec3 highlights(vec3 c){
      return min(c,vec3(.68))+.32*(1.-exp(-max(vec3(0),c-.68)/.32));
    }

    vec3 flare(vec2 p,float size,vec3 c){
      p/=size;
      float d=length(p);
      vec2 a=abs(p);
      float ray=exp(-a.x*.64-a.y*11.)+exp(-a.y*.97-a.x*12.);
      return c*(1.45*exp(-d*3.)+.28*exp(-d*.56)+ray*.66)+vec3(1.4*exp(-d*5.));
    }
    // Project the light onto the globe's east/north basis. Longitude wraps
    // continuously at the date line; avoid a whole-map mip at the seam.
    vec3 sphere(vec3 n,vec3 ray,float rim){
      bool moon=kind==3;
      vec3 light=normalize(vec3(-.93+eye.x*.21,.53+eye.y*.20,moon?.255:.18));
      float lambert=dot(n,light);
      float sun=smoothstep(-.18,.32,lambert);
      mat2 roll=rot(moon?-.12:.22),latitude=rot(moon?-.04:-.397);
      vec3 globe=n,localSun=light;
      globe.xy=roll*globe.xy;globe.yz=latitude*globe.yz;
      localSun.xy=roll*localSun.xy;localSun.yz=latitude*localSun.yz;
      float angle=turn+phase*(moon?.063:.088)+eye.x*.17;
      float lon=atan(globe.x,globe.z)+(moon?.10:.94)-angle;
      float lat=asin(clamp(globe.y,-1.,1.));
      vec2 st=vec2(.5+lon/(2.*PI),.5-lat/PI);
      vec2 dx=dFdx(st),dy=dFdy(st);
      dx.x-=round(dx.x);dy.x-=round(dy.x);
      vec3 east=vec3(globe.z,0.,-globe.x)/max(.0001,length(globe.xz));
      vec2 sunward=vec2(dot(localSun,east),dot(localSun,cross(globe,east)));
      vec2 texel=1./vec2(textureSize(surfaceMap,0));
      float spacing=max(.17,length(globe.xz));
      vec2 stepUV=texel*vec2(sunward.x/spacing,-sunward.y);
      vec4 material=textureGrad(surfaceMap,st,dx*.81,dy*.81);
      vec3 map=material.rgb;
      vec3 c;
      if(moon){
        // LOLA heights are stored at 12 steps/km. One equatorial texel spans
        // 5.33 km. Central differences resolve crater walls in grazing light.
        vec2 du=vec2(texel.x,0.),dv=vec2(0.,texel.y);
        float ew=textureGrad(surfaceMap,st+du,dx,dy).a-textureGrad(surfaceMap,st-du,dx,dy).a;
        float ns=textureGrad(surfaceMap,st-dv,dx,dy).a-textureGrad(surfaceMap,st+dv,dx,dy).a;
        vec2 slope=vec2(ew/spacing,ns)*3.1;
        float incidence=(lambert-dot(slope,sunward))*inversesqrt(1.+dot(slope,slope));
        float shadow=1.;
        if(lambert<.55){
          float horizon=0.;
          for(int i=0;i<3;i++){
            float span=2.*exp2(float(i));
            float altitude=textureGrad(surfaceMap,st+span*stepUV,dx,dy).a-material.a;
            horizon=max(horizon,altitude*4./span);
          }
          shadow=smoothstep(-.062,.025,lambert-horizon);
        }
        float direct=max(0.,incidence);
        float diffuse=direct/(direct+max(.12,1.-rim));
        float roughness=map.r-textureLod(surfaceMap,st,3.).r;
        vec3 rock=max(vec3(0),pow(map,vec3(1.17))+.52*roughness);
        c=rock*vec3(.095,.125,.19);
        c+=rock*vec3(1.12,1.09,1.055)*shadow*(.88*sqrt(direct)+.71*diffuse);
        c+=vec3(.04,.065,.115)*sq(rim)*(.33+sun);
      }else{
        float water=smoothstep(.024,.15,map.b-map.g);
        float clouds=smoothstep(.39,.85,min(map.r,map.g))*smoothstep(.40,.81,map.b);
        vec3 upwind=textureGrad(surfaceMap,st+stepUV*1.25,dx,dy).rgb;
        float shadow=smoothstep(.44,.86,min(upwind.r,min(upwind.g,upwind.b)));
        vec3 land=pow(map,vec3(.95,.94,.92))*vec3(1.08,1.13,1.16);
        vec3 ocean=vec3(.009,.065,.135)+land*vec3(.22,.65,.81);
        vec3 surface=mix(land,ocean,water);
        surface*=1.-.32*max(0.,shadow-clouds);
        float noon=sqrt(max(0.,lambert+.034));
        c=surface*(vec3(.009,.025,.071)+vec3(1.14,1.13,1.12)*noon);
        c+=vec3(.67,.81,1.)*clouds*noon*.24;
        float spec=max(0.,dot(n,normalize(light-ray)));
        c+=water*vec3(1.,.89,.68)*(.66*pow(spec,109.)+.18*pow(spec,23.));
        // The night pass samples the same coordinates and derivatives as the
        // day map. A coarser mip supplies a restrained halo around cities.
        float night=1.-smoothstep(-.21,.035,lambert);
        float lights=max(0.,material.a*1.36-.348);
        float halo=max(0.,textureLod(surfaceMap,st,2.3).a*1.36-.348);
        c+=night*(1.-.65*clouds)*(1.-.56*rim)*(lights*vec3(1.82,1.15,.55)+halo*vec3(.83,.37,.12));
        c+=vec3(.17,.062,.02)*exp(-sq((lambert-.018)*11.))*(.35+rim);
        c+=vec3(.036,.20,.58)*pow(rim,1.85)*(.11+1.43*sun);
        c+=vec3(.41,.81,1.)*pow(rim,6.)*(.14+sun);
      }
      return highlights(c);
    }
    vec3 photosphere(vec3 n){
      vec3 p=n;
      p.xz=rot(.067*phase+turn+eye.x*.16)*p.xz;
      p.yz=rot(eye.y*.10)*p.yz;
      // Triplanar patches from inside the luminous disk, away from its limb.
      vec3 w=p*p;w*=w;w/=w.x+w.y+w.z;
      vec3 c=w.z*texture(surfaceMap,vec2(.49,.506)+vec2(p.x,-p.y)*.365).rgb
            +w.x*texture(surfaceMap,vec2(.49,.506)+p.zy*.34).rgb
            +w.y*texture(surfaceMap,vec2(.49,.506)+p.xz*.34).rgb;
      vec2 flow=p.xy+vec2(.67,-.39)*p.z;
      float cells=noise(flow*121.+phase*.09)-.5;
      float plasma=noise(flow*41.+.38*cells+phase*.037);
      float pores=noise(flow*217.-plasma*2.);
      float limb=pow(1.-n.z,2.);
      vec3 disk=c*vec3(1.13,.96,.86)*(.84+.28*plasma+.31*cells+.135*pores);
      disk+=vec3(1.,.37,.025)*(.15*sq(c.g)+.82*limb);
      return disk+vec3(.16,.39,.41)*pow(max(0.,c.g),5.);
    }
    float prominence(vec2 p,float angle,vec2 extent,float drift){
      vec2 v=rot(angle+eye.x*.045)*p-vec2(.999,0.);
      if(abs(v.y)>.38 || v.x<-.08 || v.x>.44)return 0.;
      v.y+=drift*v.x*v.x;
      float turbulence=noise(v*35.+.16*phase)-.5;
      v+=.008*turbulence;
      float loop=length(v/extent);
      float striation=noise(v*127.+.21*phase)*.32;
      float arc=exp(-abs(loop-1.)*22.)+.57*exp(-abs(loop-.80)*38.);
      return (arc+striation*exp(-abs(loop-.88)*4.))*(.58+turbulence);
    }
    vec3 corona(vec2 p,float r){
      vec2 dir=p/max(r,.01);
      float d=max(0.,r-1.015);
      float eddy=noise(dir*9.+d*3.2+.06*phase)-.5;
      vec2 wind=dir+d*(.043+.36*eddy)*vec2(-dir.y,dir.x);
      float ejection=noise(wind*8.1+phase*.012);
      float filament=noise(wind*57.+phase*.036)+.48*noise(wind*167.);
      vec2 uv=vec2(.49,.506)+vec2(p.x,-p.y)*.366;
      vec4 photo=textureLod(surfaceMap,uv,0.);
      vec3 light=vec3(1.,.27,.031)*(.31*exp(-3.8*d)+.46*sq(filament)*exp(-14.*d));
      light+=vec3(1.,.58,.19)*exp(-61.*d)*(.71+filament);
      light+=vec3(1.,.39,.07)*ejection*filament*exp(-6.3*d)*.46;
      if(d<.46){
        float arc=prominence(p,-.64,vec2(.173,.091),1.67)+prominence(p,1.91,vec2(.115,.083),-2.86);
        light+=vec3(1.25,.42,.09)*arc;
      }
      return light+photo.rgb*photo.a*smoothstep(.98,1.04,r);
    }
    // Intersect an inclined plane for the spiral arms. A separate population
    // of 3D points above and below it supplies depth, dust lanes and parallax.
    vec3 spiral(vec2 q,vec2 p,float tilt){
      float r=length(q),a=atan(q.y,q.x)+phase*.042+turn;
      vec2 disk=rot(phase*.042+turn)*q;
      float gas=clouds(disk*5.+2.);
      float dust=clouds(disk*22.+gas*1.8);
      float angle=2.*(a-3.8*log(r+.16))+(gas-.5)*2.32+(dust-.5)*.85;
      float fade=1.-smoothstep(.89,1.63,r+.31*(gas-.5));
      float arm=.5+.5*cos(angle);
      float ribbon=.5+.5*cos(2.*angle+gas*2.+.2);
      float stars=pow(max(0.,dust*.8+gas*.77-.25),2.2);
      float nurseries=smoothstep(.63,.83,gas)*smoothstep(.51,.77,dust);
      vec3 blue=mix(vec3(.11,.22,.70),vec3(.67,.85,1.),dust);
      vec3 violet=mix(blue,vec3(.98,.36,.58),.55*smoothstep(.53,.80,gas));
      vec3 c=violet*(.22+2.66*arm*arm+1.1*ribbon*ribbon)*stars*fade;
      c+=vec3(1.,.14,.32)*nurseries*fade*arm*2.36;
      c+=vec3(.12,.21,.51)*exp(-r*1.38)*gas;
      float nucleus=length(p*vec2(1.,1.94));
      c+=vec3(1.,.44,.14)*exp(-nucleus*5.4)*1.47;
      c+=vec3(1.,.70,.39)*exp(-r*3.7)*(.86+gas);
      c+=vec3(1.,.83,.65)*exp(-nucleus*14.2)*4.7;
      // Intersect a second plane above the luminous disk. Near-side dust
      // moves across the bulge as the camera tips and absorbs blue first.
      float z=.044;
      vec2 nearDisk=q*(1.-z/(camera*tilt))-vec2(0.,z*sqrt(1.-tilt*tilt)/tilt);
      vec2 front=rot(phase*.042+turn)*nearDisk;
      float grain=clouds(front*36.+1.76*gas);
      float density=smoothstep(.39,.70,grain);
      float band=sin(2.*angle+grain*3.6)+.53*sin(3.*angle+grain*6.1);
      float lanes=(.48+.34*band)*density*smoothstep(.07,.36,r);
      lanes+=.93*exp(-sq((p.y+.012+grain*.105+sq(p.x)*.27)*42.))*density;
      c*=exp(-vec3(1.36,1.75,2.33)*max(lanes,0.));
      c+=vec3(1.,.61,.32)*.69*exp(-abs(p.y)*106.-abs(p.x)*4.9);
      return 1.-exp(-c*vec3(1.23,1.07,1.15));
    }
    vec3 cluster(vec2 q,vec2 p){
      float r=length(q);
      float dust=clouds(q*3.2+1.6);
      vec3 c=vec3(.32,.14,.57)*exp(-r*r*.83)*dust;
      for(int i=0;i<3;i++){
        float t=phase*.071+turn+float(i)*2.094+1.28;
        vec3 co=vec3(cos(t),sin(t)*.73,sin(t)*.69)*.83;
        vec2 v=p-co.xy*camera/(camera-co.z);
        vec3 color=i==0?vec3(.62,.33,1.):(i==1?vec3(.34,.65,1.):vec3(.95,.29,.67));
        float radius=length(v);
        float shine=1.+.085*sin(phase*.85+float(i));
        c+=flare(v,(i==0?.114:.073)*shine,color);
        c+=color*exp(-4.3*radius)*(dust+.25);
        vec2 crossRay=abs(rot(.27)*v);
        c+=color*exp(-crossRay.y*186.-crossRay.x*3.8)*.61;
        c+=vec3(1.,.89,1.)*exp(-radius*63.)*3.35;
        c+=color*pow(dust,3.)*exp(-3.*radius)*2.5;
      }
      return c;
    }
    vec3 track(vec2 q,vec2 p,float tilt,float r0,float t){
      float r=length(q);
      float diff=r-r0;
      float delta=max(fwidth(r),.0001);
      float d=abs(diff)/delta;
      float theta=atan(q.y,q.x);
      float light=.48+.35*sin(theta+1.8)+.16*cos(2.*theta+phase*.31);
      vec3 metal=mix(tint,vec3(.98,.94,.88),smoothstep(-.8,.8,sin(theta+2.)));
      float fine=exp(-sq(d/scale*1.55));
      float bloom=.22*exp(-d/scale*.48);
      float rail=.18*exp(-abs(diff-.043)/delta/scale*1.8);
      vec3 c=metal*(fine+bloom+rail)*(.22+.64*light)*(1.-smoothstep(.24,.48,abs(diff)));
      float angle=t+phase*.09;
      vec3 satellite=vec3(cos(angle),sin(angle)*tilt,-sin(angle)*sqrt(1.-tilt*tilt))*r0;
      vec2 point=p-satellite.xy*camera/(camera-satellite.z);
      float trail=mod(angle-theta,2.*PI);
      c+=metal*exp(-trail*3.9-d/scale*.49)*(1.-smoothstep(.24,.48,abs(diff)));
      c+=flare(point,.048,metal);
      return c;
    }
    // Sunlit companion on the outer orbit, moving through the same depth
    // projection as the track. At small sizes a simple glint is more legible.
    vec4 moonlet(vec2 p,float screenRadius){
      float d=length(p);
      float edge=.68/screenRadius;
      float mask=1.-smoothstep(1.-edge,1.+edge,d);
      vec3 normal=vec3(p,sqrt(max(0.,1.-d*d)));
      float light=max(0.,dot(normal,normalize(vec3(-.92,.37,.21))));
      float rock=.52+.35*noise(normal.xy*6.+normal.z*3.)+.24*noise(normal.xy*21.);
      vec3 c=rock*(vec3(.065,.09,.16)+vec3(1.,.94,.88)*pow(light,.57));
      c+=vec3(.19,.32,.62)*sq(1.-normal.z);
      return vec4(c,mask);
    }
    void main(){
      vec2 p=(gl_FragCoord.xy/scale-center)/radius;
      float r=length(p);
      vec3 ray=normalize(vec3(p,-camera));
      float roll=(kind==1?.37:(kind==3?-.23:.29))+eye.x*.07;
      float tilt=(kind==1?.395:.31)+eye.y*.08;
      vec2 screenPlane=rot(-roll)*p;
      float h=sqrt(1.-tilt*tilt);
      float planeDepth=camera*tilt/max(.01,camera*tilt-screenPlane.y*h);
      vec2 q=screenPlane*planeDepth*vec2(1.,1./tilt);
      vec3 c=vec3(0);
      float opacity=0.;
      float b=dot(origin,ray);
      float disc=b*b-camera*camera+1.;
      float hit=-b-sqrt(max(0.,disc));
      vec3 n=normalize(origin+ray*hit);
      bool roundBody=kind==0 || kind==2 || kind==3;
      if(roundBody){
        float edge=max(fwidth(disc),.0001);
        opacity=smoothstep(-edge,edge,disc);
        if(kind==0){
          if(disc<edge)c=corona(p,r)*(1.-opacity);
          if(disc>-edge)c+=photosphere(n)*opacity;
        }else{
          float rim=1.-max(0.,dot(n,-ray));
          if(disc>-edge)c=sphere(n,ray,rim)*opacity;
          if(disc<edge){
            float d=max(0.,r-1.016);
            float sunlight=.5+.5*dot(p/max(.1,r),vec2(-.78,.62));
            vec3 atmosphere=vec3(.055,.40,1.)*(.16*exp(-5.3*d)+1.16*exp(-76.*d));
            vec3 scatter=vec3(.69,.89,1.)*exp(-114.*d)*sq(sunlight);
            vec3 glow=kind==2 ? atmosphere+scatter : vec3(.36,.47,.74)*(.1*exp(-12.*d)+.38*exp(-94.*d));
            c+=glow*(.09+.98*sunlight)*(1.-opacity);
          }
        }
      }else if(kind==1){
        if(length(q)<2.1)c=spiral(q,screenPlane,tilt);
        c+=tint*.052*exp(-1.65*r*r);
      }else c=cluster(q,screenPlane);

      float occlusion=roundBody && planeDepth>hit/camera ? 1.-opacity : 1.;
      float ring=kind==1?1.64:1.43;
      vec3 arc=track(q,screenPlane,tilt,ring,kind==1?3.51:3.62);
      c+=arc*occlusion*(kind==1?.45:.82);
      // The thin outer orbit has a different inclination and a slower satellite.
      vec2 s=rot(-roll-.085)*p;
      float incline=tilt+.035;
      float z=camera*incline/max(.01,camera*incline-s.y*sqrt(1.-incline*incline));
      vec2 q2=s*z*vec2(1.,1./incline);
      float orbit=length(q2)-(ring+.24);
      float fine=abs(orbit)/max(.0001,fwidth(orbit));
      float fade=roundBody && z>hit/camera ? 1.-opacity : 1.;
      c+=tint*fade*.34*exp(-fine/scale*1.84)*(1.-smoothstep(.25,.45,abs(orbit)));
      float a=phase*.053+(kind==2?.46:.11);
      vec3 pos=vec3(cos(a),sin(a)*incline,-sin(a)*sqrt(1.-incline*incline))*(ring+.24);
      float zoom=camera/(camera-pos.z);
      vec2 spot=s-pos.xy*zoom;
      if(kind==2 && radius>68.){
        if(dot(spot,spot)<.035){
          vec4 moon=moonlet(spot/(.099*zoom),.099*zoom*radius*scale);
          c=mix(c,moon.rgb,moon.a*fade);
          opacity=max(opacity,moon.a*fade);
        }
      }else c+=flare(spot,.032,vec3(.72,.88,1.))*fade;
      float emission=max(c.r,max(c.g,c.b));
      opacity=max(opacity,clamp(emission,0.,1.));
      // The outer corona and moving arcs can extend beyond the viewport.
      // Dissolve them into exactly the same paper as the background pass.
      vec2 distanceToEdge=min(uv,1.-uv)*screen;
      float feather=smoothstep(1.,max(3.,min(44.,radius*.29)),min(distanceToEdge.x,distanceToEdge.y));
      frag=vec4(c,opacity)*(visibility*feather);
    }`;
  // Deterministic point positions stay on the GPU. The spiral uses the same
  // logarithmic pitch, camera and orbit plane as the dust in the fragment pass.
  const stars=`#version 300 es
    precision highp float;
    uniform float scale,phase,radius,visibility,turn,day;
    uniform vec2 screen,center,eye;
    uniform int kind;
    out vec3 hue;
    out float glow;
    out float coverage;
    float random(inout uint s){
      s=s*747796405u+2891336453u;
      uint v=((s>>((s>>28u)+4u))^s)*277803737u;
      return float((v>>22u)^v)/4294967295.;
    }
    mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
    void main(){
      uint seed=uint(gl_VertexID)+41u;
      float a=random(seed),b=random(seed),c=random(seed),d=random(seed);
      float e=random(seed),f=random(seed),g=random(seed);
      vec2 pixel;
      float size;
      coverage=0.;
      if(kind<0){
        float z=.08+c*c;
        pixel=fract(vec2(a,b)+eye*z*.012+vec2(.00028,-.00018)*phase*z)*screen;
        glow=pow(d,26.);
        size=(.47+z*.83+glow*5.)*scale;
        hue=mix(vec3(.51,.69,1.),vec3(1.,.79,.55),smoothstep(.61,1.,f));
        hue*=(.28+.66*e+glow*1.5)*(.83+.17*sin(g*235.+phase*1.4));
        vec2 margin=min(pixel,screen-pixel)/radius;
        float distance=length((pixel-center)/radius);
        float density=(1.-smoothstep(1.38,2.85,distance))*smoothstep(.06,.72,min(margin.x,margin.y));
        density*=1.-smoothstep(1.47,1.94,(pixel.x-center.x)/radius);
        float ink=day*smoothstep(1.02,1.95,distance)*(.16+.41*g);
        hue=mix(hue,vec3(.25,.38,.67),ink);
        coverage=ink*density;
        hue*=density*(1.-ink);
      }else{
        float tilt=(kind==1?.395:.31)+eye.y*.08;
        float roll=(kind==1?.37:.29)+eye.x*.07;
        float h=sqrt(1.-tilt*tilt);
        float r=.014+pow(a,.72)*1.57;
        float angle=3.8*log(r+.16)+float(gl_VertexID%2)*3.141593-.042*phase-turn;
        angle+=(b+c+e-1.5)*(.54+.35*r);
        if(g>.82 || kind==4)angle=b*6.283+.04*phase+turn;
        float height=(f+d-1.)*(g>.92?.56:.16);
        vec3 point=vec3(r*cos(angle),r*sin(angle)*tilt+height*h,-r*sin(angle)*h+height*tilt);
        float perspective=5.5/(5.5-point.z);
        pixel=center+rot(roll)*point.xy*perspective*radius;
        float scatter=pow(random(seed),32.);
        glow=scatter*.86;
        size=(.64+scatter*3.2)*perspective*clamp(radius/130.,.6,1.85)*scale;
        vec3 cold=kind==1?vec3(.54,.72,1.):vec3(.82,.51,1.);
        hue=mix(cold,vec3(1.,.69,.42),smoothstep(.47,.96,e)+.6*exp(-3.*r));
        hue*=visibility*(.19+.31*c+.58*scatter)*(1.-smoothstep(1.02,1.6,r));
        hue*=.16+.84*smoothstep(.065,.42,r);
        hue*=min(1.,radius*scale/85.);
        vec2 margin=min(pixel,screen-pixel);
        hue*=smoothstep(4.,max(6.,radius*.24),min(margin.x,margin.y));
      }
      gl_Position=vec4(2.*pixel/screen-1.,0.,1.);
      gl_PointSize=max(1.,size);
      hue*=min(1.,size);
      coverage*=min(1.,size);
    }`;
  const glints=`#version 300 es
    precision highp float;
    in vec3 hue;
    in float glow;
    in float coverage;
    out vec4 frag;
    void main(){
      vec2 p=abs(gl_PointCoord-.5);
      float d=dot(p,p);
      float k=exp(-d*(12.+glow*70.));
      k+=glow*(exp(-min(p.x,p.y)*41.-max(p.x,p.y)*5.)+.23*exp(-d*11.));
      frag=vec4(hue*k,clamp(max(coverage,max(hue.r,max(hue.g,hue.b)))*k,0.,1.));
    }`;

  const programs=[];
  function program(vertex,fragment){
    const id=gl.createProgram();
    const shaders=[[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]].map(([type,source])=>{
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(id,shader);
      return shader;
    });
    gl.linkProgram(id);
    for(const shader of shaders)gl.deleteShader(shader);
    const pass={id,u:{}};
    programs.push(pass);
    return pass;
  }
  const clouds=program(quad,mist),sky=program(quad,background),body=program(quad,bodies),points=program(stars,glints);
  const parallel=gl.getExtension('KHR_parallel_shader_compile');
  const kinds={Sol:0,Astra:1,Terra:2,Luna:3,Other:4};
  const maps=new Map();
  let ready=false,noise=null,atlas=null,disposed=false;
  const deadline=performance.now()+2500;
  function texture(width,height,pixels,repeat=false){
    const value=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,value);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    if(!width){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);
    }else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    return value;
  }
  function initialize(){
    if(parallel && programs.some(p=>!gl.getProgramParameter(p.id,parallel.COMPLETION_STATUS_KHR))){
      if(performance.now()>=deadline)failed();else redraw();
      return false;
    }
    for(const {id,u} of programs){
      if(!gl.getProgramParameter(id,gl.LINK_STATUS)){
        console.warn('Galaxy Model Selector',gl.getProgramInfoLog(id));
        failed();return false;
      }
      gl.useProgram(id);
      for(let i=gl.getProgramParameter(id,gl.ACTIVE_UNIFORMS)-1;i>=0;i--){
        const {name}=gl.getActiveUniform(id,i);
        u[name]=gl.getUniformLocation(id,name);
      }
      for(const [key,slot] of [['grains',0],['nebula',1],['surfaceMap',2]]){
        if(u[key])gl.uniform1i(u[key],slot);
      }
    }
    ready=true;
    return true;
  }
  function bind(slot,value){
    gl.activeTexture(gl.TEXTURE0+slot);
    gl.bindTexture(gl.TEXTURE_2D,value);
  }
  function makeSky(){
    const pixels=new Uint8Array(256*256*4);
    let seed=173;
    for(let i=0;i<pixels.length;i+=4){
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      pixels[i]=seed>>>24;
    }
    gl.activeTexture(gl.TEXTURE0);
    noise=texture(256,256,pixels,true);
    const fbo=gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER,fbo);
    gl.activeTexture(gl.TEXTURE1);
    atlas=texture(960,640,null);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,atlas,0);
    gl.viewport(0,0,960,640);
    gl.useProgram(clouds.id);
    gl.uniform4f(clouds.u.bounds,-1,-1,2,2);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.deleteFramebuffer(fbo);
  }
  // Decode off the input thread. Alpha is an independent data channel for
  // radiance or elevation, so it must never be multiplied into the albedo.
  async function decode(uri){
    const payload=uri.slice(uri.indexOf(',')+1);
    const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(payload) :
      Uint8Array.from(atob(payload),ch=>ch.charCodeAt(0));
    return createImageBitmap(new Blob([bytes],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  }
  // Map identity invalidates late promises on close.
  function surface(images,key){
    if(!images?.[key])return null;
    if(!maps.has(key)){
      const entry={value:null};
      maps.set(key,entry);
      decode(images[key]).then(bitmap=>{
        try{
          if(maps.get(key)!==entry || gl.isContextLost())return;
          gl.activeTexture(gl.TEXTURE2);
          entry.value=texture(0,0,bitmap);
          if(key!=='Sol')gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
          redraw();
        }finally{bitmap.close();}
      }).catch(()=>{if(maps.get(key)===entry)failed();});
    }
    return maps.get(key).value;
  }
  function paint(view,images,family,colors,transition,progress,motion){
    if(disposed || (!ready && !initialize()))return null;
    if(!atlas)makeSky();
    const {width,height,cx,cy,radius}=view;
    const scale=Math.min(window.devicePixelRatio || 1,2,Math.sqrt(3200000/(width*height)));
    const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
    if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
    const {x,y,time,pan,entering,day}=motion;
    const ox=cx+radius*(x*.038+pan*.32),oy=cy+radius*(y*.035-entering*.08);
    const size=radius*(1-.14*entering-.08*Math.abs(pan));
    const ease=progress*progress*(3-2*progress);
    const color=transition ? colors[family].map((v,i)=>colors[transition.from][i]*(1-ease)+v*ease) : colors[family];
    function use(pass,px,py,r,kind,visibility=1,turn=0){
      const u=pass.u;
      gl.useProgram(pass.id);
      gl.uniform2f(u.screen,width,height);gl.uniform2f(u.center,px,py);
      gl.uniform2f(u.eye,x+pan*.84-entering*.93,y-entering*1.37);gl.uniform1f(u.radius,r);
      gl.uniform1f(u.scale,scale);gl.uniform1f(u.phase,time);
      if(u.tint)gl.uniform3fv(u.tint,color);
      if(u.day)gl.uniform1f(u.day,day ? 1 : 0);
      if(u.disk)gl.uniform1f(u.disk,(family==='Astra' ? ease : 0)+(transition?.from==='Astra' ? 1-ease : 0));
      if(u.kind){
        gl.uniform1i(u.kind,kind);gl.uniform1f(u.visibility,visibility);gl.uniform1f(u.turn,turn);
      }
      if(u.bounds)gl.uniform4f(u.bounds,-1,-1,2,2);
    }
    gl.viewport(0,0,w,h);
    gl.disable(gl.BLEND);
    bind(0,noise);bind(1,atlas);
    use(sky,cx,cy,radius,-1);
    gl.drawArrays(gl.TRIANGLES,0,3);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    use(points,cx,cy,radius,-1);
    gl.drawArrays(gl.POINTS,0,Math.min(5100,Math.ceil(width*height/245)));
    function draw(name,offset,visibility){
      if(visibility<.001)return false;
      const kind=kinds[name],map=surface(images,name);
      if(kind!==1 && kind!==4 && !map)return false;
      const r=size*(kind===1?.89:1)*(1-.38*Math.abs(offset)),px=ox+radius*offset*1.72,py=oy+radius*offset*.37;
      const turn=offset*.62+pan*.48+entering*.11;
      bind(2,map || noise);
      use(body,px,py,r,kind,visibility,turn);
      // Limit fragment work to the body's footprint, even on a wide monitor.
      const left=Math.max(0,px-r*2.4),bottom=Math.max(0,py-r*2.1);
      const right=Math.min(width,px+r*2.4),top=Math.min(height,py+r*2.1);
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.floor(left*scale),Math.floor(bottom*scale),Math.max(0,Math.ceil((right-left)*scale)),Math.max(0,Math.ceil((top-bottom)*scale)));
      gl.drawArrays(gl.TRIANGLES,0,3);
      gl.disable(gl.SCISSOR_TEST);
      if(kind===1 || kind===4){
        use(points,px,py,r,kind,visibility,turn);
        gl.drawArrays(gl.POINTS,0,kind===1 ? 22500 : 4600);
      }
      return true;
    }
    if(transition)draw(transition.from,-transition.dir*ease,1-ease);
    const shown=draw(family,transition ? transition.dir*(1-ease) : 0,transition ? ease : 1);
    gl.disable(gl.BLEND);
    return shown || !!transition;
  }
  function clear(){
    if(disposed)return;
    for(const {value} of maps.values())if(value)gl.deleteTexture(value);
    maps.clear();
    if(atlas)gl.deleteTexture(atlas);
    if(noise)gl.deleteTexture(noise);
    atlas=noise=null;
    if(canvas.width!==1 || canvas.height!==1)canvas.width=canvas.height=1;
  }
  return {paint,clear,dispose(){
    if(disposed)return;
    clear();disposed=true;
    for(const p of programs)gl.deleteProgram(p.id);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  }};
}
