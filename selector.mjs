// Galaxy Model Selector page script. No third-party dependencies.
import { thumbnails, full } from './artwork.mjs';
import {createGlobeSpin} from './globe-spin.mjs';

export const VERSION = '1.1.24';

export function isChatPage(href) {
  try {
    const u = new URL(href);
    return u.protocol === 'app:' && u.host === '-' && !u.username && !u.password &&
      u.pathname === '/index.html' && !u.hash &&
      ['', '?desktopSwitch=1', '?restoreLastRoute=1', '?restoreLastRoute=on-focus'].includes(u.search);
  } catch { return false; }
}

export function makePageScript(prices, windows, maps = {}) {
  const config = JSON.stringify({prices, windows, css:CSS.replace('__THUMBS__',thumbnails)});
  return `(async () => {
    const eligible = () => window === window.top && (${isChatPage})(location.href);
    if (!eligible()) return false;
    if (document.readyState === 'loading')
      await new Promise(resolve => document.addEventListener('DOMContentLoaded',resolve,{once:true}));
    if (!eligible() || !document.body) return false;
    ${createGlobeSpin}
    ${createModelOrbit}
    (${installModelSelector})(${JSON.stringify(VERSION)}, ${config}, ${JSON.stringify({...full,...maps})});
    return window.__galaxyModelSelector?.version === ${JSON.stringify(VERSION)} && !window.__galaxyModelSelector.disposed;
  })()`;
}

const CSS = String.raw`:root {
  --galaxy-ms-art:url("__THUMBS__");
  --galaxy-ms-ink:#241e35; --galaxy-ms-muted:#554d68;
  --galaxy-ms-surface:252 250 255; --galaxy-ms-haze:204 180 252; --galaxy-ms-line:#bcb0cf;
}
:root:is([data-theme="dark"],.dark,.dark-mode) {
  --galaxy-ms-ink:#f8f4ff; --galaxy-ms-muted:#d2c9dc;
  --galaxy-ms-surface:25 24 32; --galaxy-ms-haze:73 50 112; --galaxy-ms-line:#61586f;
}
[data-galaxy-ms-family=Sol],[data-celestial=Sol]{--galaxy-ms-pos:0%}
[data-galaxy-ms-family=Astra],[data-celestial=Astra]{--galaxy-ms-pos:25%}
[data-galaxy-ms-family=Terra],[data-celestial=Terra]{--galaxy-ms-pos:50%}
[data-galaxy-ms-family=Luna],[data-celestial=Luna]{--galaxy-ms-pos:75%}
button[data-galaxy-ms-label] > :not([data-galaxy-ms-speed-icon],[data-galaxy-ms-effort]){display:none!important}
button[data-galaxy-ms-label]{display:inline-flex;gap:4px;align-items:center;max-width:100%}
button[data-galaxy-ms-label]:focus-visible{box-shadow:none}
button[data-galaxy-ms-label]:focus-visible::after{text-decoration:underline;text-decoration-thickness:1px;text-underline-offset:2px}
button[data-galaxy-ms-label] > [data-galaxy-ms-speed-icon]{display:block;order:-1;width:14px;height:14px;flex:none;pointer-events:none;color:var(--color-text,var(--galaxy-ms-ink))}
button[data-galaxy-ms-label]::before,#galaxy-model-selector [data-celestial] {
  background:var(--galaxy-ms-art) var(--galaxy-ms-pos,100%) center / 500% 100% no-repeat;
}
button[data-galaxy-ms-label]::before{content:"";display:inline-block;width:18px;height:18px;flex:none}
button[data-galaxy-ms-label][data-galaxy-ms-family="Astra"]::before{transform:scale(1.4)}
:root:is([data-theme="dark"],.electron-dark,.dark,.dark-mode):not([data-theme="light"]) button[data-galaxy-ms-label][data-galaxy-ms-family="Astra"]::before{margin-inline:5px;transform:scale(1.85)}
button[data-galaxy-ms-label]::after{content:attr(data-galaxy-ms-label);color:var(--color-token-text-primary,var(--galaxy-ms-ink));overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
button[data-galaxy-ms-label] > [data-galaxy-ms-effort]{display:inline-flex;order:1;flex:none;gap:4px;white-space:nowrap;pointer-events:none;color:var(--color-text-tertiary,inherit)}
button[data-galaxy-ms-label][data-selected-reasoning-effort="ultra"] > [data-galaxy-ms-effort]{color:var(--color-chart-purple,inherit)}
button[data-galaxy-ms-label][data-selected-reasoning-effort="persistent"] > [data-galaxy-ms-effort]{color:var(--color-text-persistent,inherit)}
button[data-galaxy-ms-label] > [data-galaxy-ms-effort]::before{content:"·";color:var(--color-text-tertiary,inherit)}
#galaxy-model-selector{
  position:fixed;display:grid;grid-template-rows:minmax(0,1fr) auto;z-index:2147482500;overflow:hidden;isolation:isolate;container-type:size;
  color:var(--galaxy-ms-ink);font:14px/1.4 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif;
  --galaxy-track:#aa6bf5;--galaxy-halo:172 108 248;--galaxy-rail-near:color-mix(in srgb,var(--galaxy-track) 70%,white);
  --galaxy-ms-accent:#864acb;--galaxy-ms-on-accent:white;
  --galaxy-ms-active:color-mix(in srgb,var(--galaxy-ms-accent) 75%,var(--galaxy-ms-ink));
  --galaxy-ms-tint:color-mix(in srgb,var(--galaxy-track) 18%,rgb(var(--galaxy-ms-surface)));
  --galaxy-ms-control-line:color-mix(in srgb,var(--galaxy-ms-accent) 34%,rgb(var(--galaxy-ms-surface)));
  color-scheme:inherit;overscroll-behavior:contain;
}
#galaxy-model-selector[data-family=Sol]{
  --galaxy-track:#ff6948;--galaxy-ms-accent:#cd4229;--galaxy-halo:255 151 62;--galaxy-rail-near:#ff9b66;--galaxy-ring-width:2.8px;
}
:root:is([data-theme="dark"],.dark,.dark-mode) #galaxy-model-selector[data-family=Sol]{
  --galaxy-track:#ff8357;--galaxy-rail-near:#ffb285;
}
#galaxy-model-selector[data-family=Astra],#galaxy-model-selector[data-family=Other]{--galaxy-track:#aa6bf5;--galaxy-halo:172 108 248}
#galaxy-model-selector[data-family=Astra]{--galaxy-ms-star-glow:transparent}
#galaxy-model-selector[data-family=Terra]{--galaxy-track:#5fa8e9;--galaxy-ms-accent:#1c6db1;--galaxy-halo:87 156 245}
#galaxy-model-selector[data-family=Luna]{--galaxy-track:#a7a4bd;--galaxy-ms-accent:#69677f;--galaxy-halo:184 179 218}
:root:is([data-theme="dark"],.dark,.dark-mode) #galaxy-model-selector{
  --galaxy-ms-accent:color-mix(in srgb,var(--galaxy-track) 78%,white);--galaxy-ms-on-accent:rgb(var(--galaxy-ms-surface));
}
#galaxy-model-selector,#galaxy-model-selector *{box-sizing:border-box}
#galaxy-model-selector::before{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:
    radial-gradient(ellipse 50% 32% at 68% 62%,rgb(var(--galaxy-ms-surface)/.98) 21%,rgb(var(--galaxy-ms-surface)/.94) 53%,transparent 100%),
    radial-gradient(ellipse 29% 31% at 19% 59%,rgb(var(--galaxy-ms-surface)/.84) 20%,transparent 88%),
    radial-gradient(ellipse 28% 28% at 19% 58%,var(--galaxy-ms-star-glow,rgb(var(--galaxy-halo)/.21)),transparent 93%),
    radial-gradient(ellipse 71% 39% at 54% 47%,rgb(var(--galaxy-ms-haze)/.64) 10%,rgb(var(--galaxy-ms-surface)/.90) 63%,transparent 100%),
    radial-gradient(ellipse 76% 19% at 50% 93%,rgb(var(--galaxy-ms-surface)/.98) 28%,rgb(var(--galaxy-ms-surface)/.80) 67%,transparent 100%);
}
/* A transparent seam at row 460 lets the two halves sit at opposite edges of a tall panel. */
#galaxy-model-selector .galaxy-ms-star-field{
  display:none;
  --field-width:min(100cqw,calc(100cqh * 2002 / 786));
  position:absolute;inset:0;width:var(--field-width);margin-inline:auto;pointer-events:none;
  border:0 solid transparent;border-image-slice:460 0 326 0;
  border-image-width:calc(var(--field-width) * 460 / 2002) 0 calc(var(--field-width) * 326 / 2002) 0;
}
:root:is([data-theme="dark"],.electron-dark,.dark,.dark-mode):not([data-theme="light"]) #galaxy-model-selector .galaxy-ms-star-field{display:block;filter:brightness(1.3)}
#galaxy-model-selector button{appearance:none;cursor:pointer;background:none;border:0;padding:0;color:inherit;font:inherit;touch-action:manipulation}
#galaxy-model-selector button:disabled{cursor:default;opacity:.47}
#galaxy-model-selector :is(button,input):focus-visible{outline:2px solid var(--galaxy-ms-accent);outline-offset:2px;border-radius:6px}
#galaxy-model-selector .galaxy-ms-close{position:absolute;z-index:5;top:12px;right:16px;width:30px;height:30px;border-radius:50%;background:rgb(var(--galaxy-ms-surface)/.75);font:300 24px/1 system-ui;color:var(--galaxy-ms-muted)}
#galaxy-model-selector .galaxy-ms-stage{position:absolute;inset:18% 0 9%;touch-action:pan-y;user-select:none}
#galaxy-model-selector .galaxy-ms-orbits,#galaxy-model-selector .galaxy-ms-links{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
#galaxy-model-selector .galaxy-ms-orbits{z-index:0}
#galaxy-model-selector .galaxy-ms-links{z-index:1}
#galaxy-model-selector .galaxy-ms-wire{stroke:var(--galaxy-track);stroke-width:1.55}
#galaxy-model-selector .galaxy-ms-wire-halo{stroke:var(--galaxy-track);stroke-width:6;opacity:.23}
#galaxy-model-selector .galaxy-ms-pin{fill:white;stroke:var(--galaxy-track);stroke-width:1.6}
#galaxy-model-selector .galaxy-ms-sunlight{display:none}
#galaxy-model-selector[data-family=Sol] .galaxy-ms-sunlight{display:inline}
#galaxy-model-selector[data-family=Sol] .galaxy-ms-wire-halo{stroke-width:4;opacity:.95;filter:drop-shadow(0 0 2.4px #ff7959)}
#galaxy-model-selector[data-family=Sol] .galaxy-ms-wire{stroke:#fffaf6;stroke-width:1.6}
#galaxy-model-selector[data-family=Sol] .galaxy-ms-pin{filter:drop-shadow(0 0 2px #ff8e70)}
#galaxy-model-selector nav{position:absolute;inset:0;z-index:2;pointer-events:none}
#galaxy-model-selector nav button{
  --disk:clamp(44px,min(9cqw,15cqh),124px);
  position:absolute;left:var(--x);top:calc(var(--y) - var(--disk));width:var(--disk);height:var(--disk);
  transform:translateX(-50%);pointer-events:auto;border-radius:50%;touch-action:pan-y;
  transition:left .36s cubic-bezier(.23,.8,.22,1),top .36s cubic-bezier(.23,.8,.22,1),width .36s,height .36s;
}
#galaxy-model-selector nav button[data-slot="0"]{--disk:clamp(96px,min(26cqw,38cqh),328px);z-index:2}
#galaxy-model-selector nav button:not([data-slot="0"]){top:calc(var(--y) - var(--disk) - clamp(18px,2cqw,28px))}
#galaxy-model-selector [data-slot="0"]::before{content:"";position:absolute;left:8%;right:8%;bottom:4%;height:12%;border-radius:50%;border:1px solid var(--galaxy-track);box-shadow:0 0 9px rgb(var(--galaxy-halo)/.4),inset 0 0 8px rgb(var(--galaxy-halo)/.24);transform:rotate(-3deg)}
#galaxy-model-selector[data-family=Sol] [data-slot="0"]::before{border-color:#fffaf6;box-shadow:0 0 0 1px #ff926c,0 0 5px #ff8d67,inset 0 0 4px #ff9e7d}
#galaxy-model-selector [data-celestial]{display:block;position:absolute;inset:0;transition:transform .18s ease-out;pointer-events:none}
#galaxy-model-selector[data-hd=true] [data-celestial]{background-position:center;background-size:contain;background-repeat:no-repeat}
#galaxy-model-selector [data-slot="0"]:not([data-family=Astra]){background:radial-gradient(ellipse closest-side,rgb(var(--galaxy-halo)/.27) 44%,rgb(var(--galaxy-halo)/.16) 72%,transparent 102%)}
/* Distant objects sit behind the moving disk, in the gaps above and below its arms. */
:root:is([data-theme="dark"],.electron-dark,.dark,.dark-mode):not([data-theme="light"]) #galaxy-model-selector [data-family=Astra][data-slot="0"]{
  --galaxy-ms-starlight:206 224 251;
  --galaxy-ms-stardust:238 199 161;
  --galaxy-ms-star:radial-gradient(closest-side,rgb(var(--galaxy-ms-starlight)/.85) 12%,rgb(var(--galaxy-ms-starlight)/.45) 47%,transparent);
  background:
    var(--galaxy-ms-star) 4% 45% / 2.8px 2.8px,
    var(--galaxy-ms-star) 46% 15% / 3.6px 3.6px,
    var(--galaxy-ms-star) 70% 81% / 2.4px 2.4px,
    var(--galaxy-ms-outer-stars,none);
  background-repeat:no-repeat;
}
:root:is([data-theme="dark"],.electron-dark,.dark,.dark-mode):not([data-theme="light"]) #galaxy-model-selector [data-family=Astra][data-slot="0"]::after{
  content:"";position:absolute;z-index:-1;pointer-events:none;left:12%;top:21%;
  width:clamp(11px,10%,30px);aspect-ratio:1;transform:rotate(65deg);opacity:.64;
  background:var(--galaxy-ms-art) 25% center / 500% 100% no-repeat;
}
@container (min-width:640px) and (min-height:395px){
  #galaxy-model-selector [data-family=Astra][data-slot="0"]{
    --galaxy-ms-outer-stars:
      radial-gradient(ellipse closest-side,rgb(var(--galaxy-ms-stardust)/.83) 6%,rgb(var(--galaxy-ms-stardust)/.42) 28%,rgb(var(--galaxy-ms-stardust)/.16) 55%,transparent) 87% 69% / 6% 2.5%,
      var(--galaxy-ms-star) 9% 33% / 1.8px 1.8px,
      var(--galaxy-ms-star) 29% 9% / 2.2px 2.2px,
      var(--galaxy-ms-star) 62% 20% / 1.8px 1.8px,
      var(--galaxy-ms-star) 95% 58% / 2.5px 2.5px,
      var(--galaxy-ms-star) 56% 74% / 2px 2px;
  }
}
#galaxy-model-selector [data-celestial]{--galaxy-ms-hover-scale:1.06}
#galaxy-model-selector [data-celestial=Astra]{--galaxy-ms-hover-scale:1.16}
#galaxy-model-selector[data-hd=true] [data-celestial=Astra]:has(> [data-globe-surface]){background-size:0 0}
#galaxy-model-selector nav button:enabled:hover [data-celestial]{transform:translateY(-3%) scale(var(--galaxy-ms-hover-scale))}
#galaxy-model-selector [data-globe-surface]{display:block;width:100%;height:100%;object-fit:contain;object-position:center;pointer-events:none;opacity:1}
#galaxy-model-selector .galaxy-ms-caption{position:absolute;top:100%;left:50%;transform:translateX(-50%);font-size:clamp(13px,1.4cqw,21px);font-weight:620;
  text-shadow:0 1px 5px rgb(var(--galaxy-ms-surface)),0 0 12px rgb(var(--galaxy-ms-surface));white-space:nowrap}
#galaxy-model-selector [data-slot="0"] [data-celestial]{inset:5% -5% -5%}
/* Let the inclined disk span the foreground. The narrow two-column orbit needs the standard fit. */
@container (height > 260px) or (width >= 640px){
  #galaxy-model-selector [data-slot="0"] [data-celestial=Astra]{
    inset:51% auto auto 50%;translate:-50% -50%;width:min(140%,30cqw);aspect-ratio:1;
  }
}
#galaxy-model-selector [data-slot="0"] .galaxy-ms-caption{font-size:clamp(17px,2.1cqw,32px);font-weight:680}
#galaxy-model-selector [data-slot="0"] .galaxy-ms-caption::after{content:"";display:block;margin:2px auto;width:80%;height:2px;background:var(--galaxy-track);border-radius:100%;box-shadow:0 0 6px var(--galaxy-track)}
#galaxy-model-selector[data-family=Sol] [data-slot="0"] .galaxy-ms-caption::after{background:#fffaf6;box-shadow:0 0 0 1px var(--galaxy-track),0 0 6px var(--galaxy-track)}
#galaxy-model-selector .galaxy-ms-models{position:absolute;z-index:3;top:46%;left:46.6%;right:5%;max-height:51%;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;padding:2px 4px;scroll-padding:2px}
#galaxy-model-selector [data-model-id]{position:relative;width:100%;display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:clamp(6px,.9cqw,14px);align-items:center;text-align:start;min-height:52px;padding:9px 7px;
  background:linear-gradient(90deg,transparent,rgb(var(--galaxy-ms-surface)/.8) 18%,rgb(var(--galaxy-ms-surface)/.66) 78%,transparent);border-radius:6px}
#galaxy-model-selector [data-model-id]::after{position:absolute;content:"";bottom:0;left:4%;right:0;height:1px;background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--galaxy-track) 48%,transparent),transparent)}
#galaxy-model-selector [data-model-id]:enabled:hover{background:linear-gradient(90deg,transparent,rgb(var(--galaxy-halo)/.18),transparent)}
#galaxy-model-selector .galaxy-ms-name{font-size:clamp(16px,1.85cqw,28px);line-height:1.16;font-weight:620;overflow-wrap:anywhere}
#galaxy-model-selector .galaxy-ms-price{display:block;margin-top:2px;font-size:clamp(11px,.91cqw,14px);line-height:1.35;font-variant-numeric:tabular-nums;color:var(--galaxy-ms-muted)}
#galaxy-model-selector .galaxy-ms-window{font-size:clamp(12px,1.05cqw,16px);border-left:1px solid var(--galaxy-ms-line);padding-left:8px;font-weight:600}
#galaxy-model-selector .galaxy-ms-window small{font-size:.83em;font-weight:450}
#galaxy-model-selector .galaxy-ms-check{width:18px;height:18px;border-radius:100%;border:1.5px solid color-mix(in srgb,var(--galaxy-ms-muted) 65%,var(--galaxy-track));text-align:center;font:650 12px/16px system-ui}
#galaxy-model-selector [aria-pressed=true] .galaxy-ms-check{background:var(--galaxy-ms-accent);border-color:var(--galaxy-ms-accent);color:var(--galaxy-ms-on-accent)}
#galaxy-model-selector .galaxy-ms-controls{position:absolute;z-index:4;left:7%;right:7%;bottom:6%;display:flex;align-items:center;justify-content:center;gap:clamp(12px,3cqw,48px);font-weight:600}
#galaxy-model-selector .galaxy-ms-setting,#galaxy-model-selector .galaxy-ms-effort{display:flex;align-items:center;gap:clamp(7px,1.3cqw,20px)}
#galaxy-model-selector .galaxy-ms-controls span{white-space:nowrap}
#galaxy-model-selector .galaxy-ms-segments {
  display:grid;grid-auto-flow:column;grid-auto-columns:1fr;align-items:stretch;
  border-radius:100px;background:rgb(var(--galaxy-ms-surface)/.85);box-shadow:0 0 0 1px var(--galaxy-ms-control-line)
}
#galaxy-model-selector .galaxy-ms-segments button {
  position:relative;isolation:isolate;min-height:36px;padding:5px clamp(9px,1.6cqw,24px);
  border-radius:0;white-space:nowrap
}
/* Only the highlight is rounded. Adjacent buttons meet across the full height of the control. */
#galaxy-model-selector .galaxy-ms-segments button::before {
  content:"";position:absolute;inset:1px;z-index:-1;border-radius:100px;pointer-events:none
}
#galaxy-model-selector .galaxy-ms-segments button:enabled:hover::before {background:color-mix(in srgb,var(--galaxy-track) 13%,transparent)}
#galaxy-model-selector .galaxy-ms-segments button[aria-pressed=true] {color:var(--galaxy-ms-active)}
#galaxy-model-selector .galaxy-ms-segments button[aria-pressed=true]::before,
#galaxy-model-selector .galaxy-ms-segments button[aria-pressed=true]:enabled:hover::before {
  background:var(--galaxy-ms-tint);box-shadow:0 0 0 1px var(--galaxy-ms-accent) inset
}
#galaxy-model-selector .galaxy-ms-segments button[data-tier-pending]::before{outline:1px dashed var(--galaxy-ms-accent);outline-offset:-2px}
#galaxy-model-selector .galaxy-ms-scale{width:clamp(126px,29cqw,480px)}
#galaxy-model-selector .galaxy-ms-range{display:block;width:calc(100% - var(--galaxy-ms-step-width));height:18px;margin:0 auto;padding:0;background:none;appearance:none;cursor:pointer}
#galaxy-model-selector .galaxy-ms-range::-webkit-slider-runnable-track{height:3px;border-radius:3px;background:linear-gradient(to right,var(--galaxy-ms-accent) var(--galaxy-ms-fill),var(--galaxy-ms-control-line) var(--galaxy-ms-fill))}
#galaxy-model-selector .galaxy-ms-range::-webkit-slider-thumb{appearance:none;width:15px;height:15px;margin-top:-6px;border:3px solid var(--galaxy-ms-accent);border-radius:50%;background:rgb(var(--galaxy-ms-surface));box-shadow:0 0 5px rgb(var(--galaxy-halo)/.55)}
#galaxy-model-selector .galaxy-ms-ticks{display:flex}
#galaxy-model-selector[data-pointer-open] [data-model-id]:focus{outline:none}
#galaxy-model-selector .galaxy-ms-ticks button{flex:1;min-width:0;min-height:20px;font-size:12px;white-space:nowrap;color:var(--galaxy-ms-muted)}
#galaxy-model-selector .galaxy-ms-ticks [aria-pressed=true]{color:var(--galaxy-ms-active);font-weight:650}
#galaxy-model-selector [hidden]{display:none!important}
@container (max-width:639px) or (max-height:394px){
  #galaxy-model-selector::before{background:
    radial-gradient(ellipse 71% 39% at 54% 27%,rgb(var(--galaxy-ms-haze)/.32),transparent 100%),
    radial-gradient(ellipse 89% 70% at 52% 57%,rgb(var(--galaxy-ms-surface)/.99) 34%,rgb(var(--galaxy-ms-surface)/.91) 71%,transparent 100%)}
  #galaxy-model-selector .galaxy-ms-stage{position:relative;inset:auto;grid-row:1;min-height:0;margin:2% 0 6px}
  #galaxy-model-selector .galaxy-ms-links{display:none}
  #galaxy-model-selector .galaxy-ms-orbits,#galaxy-model-selector nav{height:50%}
  #galaxy-model-selector nav button{--disk:clamp(28px,min(10cqw,10cqh),59px)}
  #galaxy-model-selector nav button[data-slot="0"]{--disk:clamp(40px,min(17cqw,15cqh),82px)}
  #galaxy-model-selector .galaxy-ms-models{top:51%;left:7%;right:7%;max-height:49%}
  #galaxy-model-selector .galaxy-ms-controls{position:relative;inset:auto;grid-row:2;margin:0 4% 8px;flex-wrap:wrap;gap:6px 14px}
  #galaxy-model-selector .galaxy-ms-controls{display:grid;grid-template-columns:minmax(0,1fr);justify-items:center}
  #galaxy-model-selector .galaxy-ms-scale{width:clamp(165px,47cqw,260px)}
  #galaxy-model-selector .galaxy-ms-models button{min-height:42px;padding:5px}
  #galaxy-model-selector .galaxy-ms-window small{display:none}
  #galaxy-model-selector .galaxy-ms-close{top:4px;right:4px}
}
@container (max-height:260px){
  #galaxy-model-selector .galaxy-ms-stage{margin:0 0 4px}
  #galaxy-model-selector nav,#galaxy-model-selector .galaxy-ms-orbits{width:44%;height:90%}
  #galaxy-model-selector .galaxy-ms-models{top:4px;bottom:0;left:47%;right:32px;max-height:none}
  #galaxy-model-selector .galaxy-ms-window{display:none}
  #galaxy-model-selector .galaxy-ms-controls{display:flex;gap:2px 9px;margin-bottom:2px}
  #galaxy-model-selector .galaxy-ms-scale{width:clamp(150px,28cqw,260px)}
}
@media(prefers-reduced-motion:reduce){#galaxy-model-selector *,#galaxy-model-selector *::after{transition:none!important}}
`;

// The paths are UI geometry. Their strokes stay in CSS pixels at every scale and DPR.
function createModelOrbit(panel, nav, list, listen, switchFamily, dismiss) {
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
  let frame=0,lastBounds='',drag=null,suppressClick=false,pane=null,composer=null,header=null,trigger=null;
  const resize=new ResizeObserver(()=>place());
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
    }
    queueLinks();
  }
  function attach(anchor){
    trigger=anchor;
    pane=anchor.closest('[data-app-action-timeline-scroll],.thread-scroll-container') ||
         anchor.closest('[data-app-shell-active-page="true"],[data-app-shell-main-pane],main');
    composer=anchor.closest('[data-codex-composer-root]')||anchor;
    header=document.querySelector('[data-app-shell-titlebar]');
    for(const el of new Set([pane,composer,header,anchor,list,stage].filter(Boolean)))resize.observe(el);
    place();
  }
  function detach(){resize.disconnect();cancelAnimationFrame(frame);frame=0;lastBounds='';drag=null;suppressClick=false;trigger=pane=composer=header=null;}
  const candidates=()=>[...nav.children].filter(b=>!b.hidden && !b.disabled);
  function step(dir,focus){
    const choices=candidates(),i=choices.findIndex(b=>b.getAttribute('aria-pressed')==='true');
    const next=choices[(i+dir+choices.length)%choices.length];if(!next)return;
    switchFamily(next.dataset.family);if(focus)next.focus({preventScroll:true});
  }
  listen(nav,'keydown',e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();e.stopPropagation();step(e.key==='ArrowRight'?1:-1,true);}
  });
  listen(stage,'pointerdown',e=>{
    suppressClick=false;
    if(e.button!==0||!e.isPrimary||e.target.closest('.galaxy-ms-models'))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  });
  listen(stage,'pointerup',e=>{
    const start=drag;drag=null;if(!start||e.pointerId!==start.id)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;
    if(Math.abs(dx)>38 && Math.abs(dx)>Math.abs(dy)*1.3){suppressClick=true;step(dx<0?1:-1,false);}
  });
  listen(stage,'pointercancel',()=>{drag=null;});
  listen(stage,'click',e=>{if(suppressClick){suppressClick=false;e.preventDefault();e.stopPropagation();}},true);
  listen(list,'scroll',queueLinks);
  return {attach,detach,place,queueLinks,layoutFamilies};
}

function installModelSelector(version, config, artwork) {
  const GLOBAL = '__galaxyModelSelector';
  const previous = window[GLOBAL];
  if (previous?.version === version && !previous.disposed) {
    previous.setMetadata(config);
    return;
  }
  previous?.dispose();
  const selector = '[data-codex-composer-root] button[data-composer-navigation-target="reasoning"],button[data-codex-intelligence-trigger]';
  const otherFamily = 'Other';
  const namedFamilies = ['Sol', 'Astra', 'Terra', 'Luna'];
  const families = [...namedFamilies, otherFamily];
  const messages = {
    zh: {
      selectModel:'选择模型', close:'关闭星轨', closeTitle:'关闭 (Esc)', families:'模型系列', models:'可用模型', other:'其他',
      speed:'速度', speedMode:'速度模式', reasoning:'推理强度', reasoningEffort:'推理强度', syncingSpeed:'正在与 Codex 同步速度档位',
      speeds:{standard:'标准', priority:'快速', ultrafast:'极速'},
      efforts:{none:'无', minimal:'最低', low:'低', medium:'中', high:'高', xhigh:'极高', max:'最高', ultra:'Ultra', persistent:'持续'},
      noPrice:'未配置定价', defaultPrice:'默认', input:'输入', cachedInput:'缓存', output:'输出',
      priceTitle:'美元 / 百万 Token（输入、缓存输入、输出基础价）', context:'上下文', contextWindow:'上下文窗口'
    },
    en: {
      selectModel:'Select model', close:'Close model selector', closeTitle:'Close (Esc)', families:'Model families', models:'Available models', other:'Other',
      speed:'Speed', speedMode:'Speed mode', reasoning:'Reasoning', reasoningEffort:'Reasoning effort', syncingSpeed:'Syncing speed with Codex',
      speeds:{standard:'Standard', priority:'Fast', ultrafast:'Ultrafast'},
      efforts:{none:'None', minimal:'Minimal', low:'Low', medium:'Medium', high:'High', xhigh:'XHigh', max:'Max', ultra:'Ultra', persistent:'Persistent'},
      noPrice:'No pricing configured', defaultPrice:'Default', input:'Input', cachedInput:'Cached', output:'Output',
      priceTitle:'Base prices in USD per million tokens (input, cached input, output)', context:'Context', contextWindow:'Context window'
    }
  };
  const panel = document.createElement('section');
  panel.id = 'galaxy-model-selector';
  panel.setAttribute('role','dialog');
  panel.setAttribute('data-codex-escape-boundary','');
  panel.innerHTML = `<div class="galaxy-ms-star-field" aria-hidden="true"></div>
    <button type="button" class="galaxy-ms-close">×</button>
    <div class="galaxy-ms-stage"><nav></nav><div class="galaxy-ms-models" role="group"></div></div>
    <div class="galaxy-ms-controls"><div class="galaxy-ms-setting" data-speed><span></span><div class="galaxy-ms-segments" role="group"></div></div>
    <div class="galaxy-ms-effort"><span></span><div class="galaxy-ms-scale"><input type="range" class="galaxy-ms-range" min="0" step="1"><div class="galaxy-ms-ticks"></div></div></div></div>`;
  const nav = panel.querySelector('nav'), list = panel.querySelector('.galaxy-ms-models');
  const segments = panel.querySelector('.galaxy-ms-segments'), ticks = panel.querySelector('.galaxy-ms-ticks');
  const range = panel.querySelector('input'), speedRow = panel.querySelector('[data-speed]');
  const closeButton = panel.querySelector('.galaxy-ms-close'), effortRow = panel.querySelector('.galaxy-ms-effort');
  const style = document.createElement('style');
  style.textContent = config.css;
  (document.head || document.documentElement).append(style);
  const lifetime = new AbortController();
  const listen = (node, type, callback, capture = false) =>
    node.addEventListener(type, callback, {capture, signal:lifetime.signal});
  let anchor = null, modelFamily = null, savedLabel, savedExpanded, managedLabel, frame = 0;
  let prices = config.prices, windows = config.windows, currentEfforts = [];
  const spin = createGlobeSpin(nav,listen);
  const orbit=createModelOrbit(panel,nav,list,listen,switchFamily,()=>close());
  let signature = '', listSignature = '', drawnModel = null, pending = null, openedIn = null, lastModel = null;
  const activeRoot = () => document.querySelector('[data-app-shell-active-page="true"]') || document;
  function sessionKey() {
    const root = activeRoot();
    const thread = root.querySelector('[data-above-composer-conversation-id],[data-request-user-input-auto-resolution-conversation-id]');
    return thread?.getAttribute('data-above-composer-conversation-id') || thread?.getAttribute('data-request-user-input-auto-resolution-conversation-id') || location.pathname;
  }
  function nativeProps(node) {
    const key = node && Object.keys(node).find(k => k.startsWith('__reactFiber$'));
    let fiber = key && node[key], root = fiber;
    for (let i=0; root?.return && i<180; i++) root = root.return;
    if (root?.stateNode?.current && root.stateNode.current !== root && fiber?.alternate) fiber = fiber.alternate;
    for (let i=0; fiber && i<120; i++,fiber=fiber.return) {
      const p = fiber.memoizedProps;
      if (Array.isArray(p?.models) && typeof p.onSelectModel === 'function') return p;
    }
    return null;
  }
  function familyOfModel(model) {
    const match = text => namedFamilies.find(f => text.includes(f.toLowerCase()));
    return match(String(model.displayName || '').toLowerCase()) || match(String(model.model || '').toLowerCase()) || otherFamily;
  }
  function modelVersion(model,family) {
    const id=String(model.model || ''), name=String(model.displayName || id);
    // Prefer explicit versions to numerals in provider names, dates or parameter counts.
    const candidates = [id, name].map(text => text.replace(/(?:19|20)\d{2}[-_.]\d{1,2}(?:[-_.]\d{1,2})?/g,' '));
    const number = '(\\d{1,3}(?:\\.\\d{1,3})*)';
    const end = '(?![a-z0-9]|\\.\\d)';
    const patterns = [
      new RegExp('gpt[\\s_.-]*(?:v(?:ersion)?[\\s_.-]*)?' + number + '(?=' + family + '|' + end + ')','i'),
      new RegExp('(?:^|[^a-z0-9])v(?:er(?:sion)?)?[\\s_-]*' + number + end,'i'),
      new RegExp(family + '[\\s_-]*(?:v[\\s_-]*)?' + number + end,'i'),
      new RegExp('(?:^|[^a-z0-9.])' + number + '[\\s_-]*' + family,'i')
    ];
    for (const pattern of patterns) {
      for (const text of candidates) {
        const match = text.match(pattern);
        if (match) return match[1];
      }
    }
    const dotted = new Set(candidates.flatMap(text => Array.from(text.matchAll(/(?:^|[^\da-z.])(\d{1,3}(?:\.\d{1,3})+)(?![a-z\d.]|[-_]\d)/gi), m => m[1])));
    if (dotted.size) return dotted.size === 1 ? [...dotted][0] : null;
    const integers = new Set(candidates.flatMap(text => Array.from(text.matchAll(/(?:^|[\s_-])(\d{1,2})(?=$|[\s_-])/g), m => m[1])));
    return integers.size === 1 ? [...integers][0] : null;
  }
  function identify(model) {
    const family=familyOfModel(model), name=String(model.displayName || model.model || '');
    return {family,label:family===otherFamily ? name : modelVersion(model,family) || name};
  }
  function newer(a,b) {
    for(let i=0;i<Math.max(a.length,b.length);i++) {
      const diff=(a[i] ?? 0)-(b[i] ?? 0);
      if(diff)return diff>0;
    }
    return false;
  }
  function latestInFamily(choices,family) {
    let best=null, version=null;
    for(const option of choices) {
      if(option.disabledReason!=null || familyOfModel(option.model)!==family)continue;
      const parts=modelVersion(option.model,family)?.split('.').map(Number);
      // Preserve native catalog order for equal or unrecognizable versions.
      if(!best || (parts && (!version || newer(parts,version)))){best=option.model;version=parts;}
    }
    return best;
  }
  function models(p) {
    const hidden = new Set(p.hiddenModelIds || []);
    const choices = p.modelOptions ?? p.models.map(model => ({model}));
    return choices.filter(({model:m}) => m?.model && !m.hidden && (!hidden.has(m.model) || m.model === p.model));
  }
  // Cache the immutable catalog arrays, never native callbacks or account restrictions.
  const effortLists=new WeakMap(), tierLists=new WeakMap(), empty=[];
  let catalog=null, byID=new Map();
  function efforts(model) {
    const source=model?.supportedReasoningEfforts;
    if (!Array.isArray(source)) return empty;
    if (!effortLists.has(source)) effortLists.set(source,source.map(e=>e.reasoningEffort).filter(Boolean));
    return effortLists.get(source);
  }
  function modelEffort(p,model) {
    const selected=p.reasoningEffort || anchor.dataset.selectedReasoningEffort;
    if (!Array.isArray(model.supportedReasoningEfforts)) return selected;
    const levels=efforts(model);
    if (levels.includes(selected)) return selected;
    return levels.includes(model.defaultReasoningEffort) ? model.defaultReasoningEffort : null;
  }
  const effortName = value => copy.efforts[value] || value || '';
  const tierID=v=>v==null ? null : v==='fast' ? 'priority' : v;
  function tierList(model) {
    const source=model.serviceTiers;
    if (!Array.isArray(source)) return null;
    if (!tierLists.has(source)) {
      const options=[{value:null},...source.filter(t=>t?.id).map(t=>({value:t.id,tier:t}))];
      tierLists.set(source,{options,ids:new Set(options.map(t=>tierID(t.value)))});
    }
    return tierLists.get(source);
  }
  function current(p) {
    if (catalog!==p.models) {
      catalog=p.models;byID=new Map();
      for (const m of catalog) {byID.set(m.model,m);efforts(m);tierList(m);}
    }
    return byID.get(p.model) || {model:p.model};
  }
  function speeds(p) {
    if (typeof p.onSelectServiceTier !== 'function' || p.serviceTierOptionsLoading) return [];
    const supported=tierList(current(p))?.ids;
    return (p.serviceTierOptions || []).filter(t => !t.disabled && !t.disabledReason &&
      (t.value == null || !supported || supported.has(tierID(t.value))));
  }
  const speedName = t => copy.speeds[tierID(t.value) ?? 'standard'] || t.tier?.name || t.label?.defaultMessage || t.value;
  // Codex's composer uses a filled bolt for Fast and the double bolt for Ultrafast.
  // Keep their native viewBoxes so compact and expanded composers use the same artwork.
  const fastBolt = {viewBox:'0 0 24 24', path:'M11.9125 21.4125C11.5292 21.8625 11.0292 22.0958 10.4125 22.1125C9.79586 22.1291 9.29586 21.9208 8.91252 21.4875C8.53752 21.0541 8.45836 20.4541 8.67503 19.6875L9.68752 16H4.57502C4.00836 16 3.56669 15.8375 3.25002 15.5125C2.93336 15.1791 2.77502 14.7791 2.77502 14.3125C2.77502 13.8375 2.92919 13.4125 3.23752 13.0375L12.1375 2.47497C12.5209 2.02497 13.0209 1.79164 13.6375 1.77497C14.2542 1.75831 14.75 1.96664 15.125 2.39997C15.5084 2.83331 15.5917 3.43331 15.375 4.19997L14.3125 7.99998H19.425C19.9917 7.99998 20.4334 8.16664 20.75 8.49997C21.075 8.83331 21.2375 9.23748 21.2375 9.71247C21.2375 10.1791 21.0792 10.5958 20.7625 10.9625L11.9125 21.4125Z'};
  const ultraBolt = {viewBox:'-1 -1 22 22', path:'M12.496 1.55042C13.3266 0.810781 14.6664 1.57948 14.3945 2.70277L13.3867 6.86097H18.0634C19.0535 6.86124 19.5922 8.01841 18.955 8.77601L11.248 17.9284C11.0114 18.2091 10.5914 18.2449 10.3105 18.0084C10.0297 17.7718 9.99389 17.3518 10.2304 17.0709L17.7089 8.19105H15.206C15.199 8.46403 15.1069 8.74127 14.9043 8.98206L7.24312 18.0797C6.45061 19.0208 4.92981 18.25 5.21968 17.0543L6.1689 13.1383H1.7607C0.663874 13.1383 0.0668853 11.8562 0.773392 11.0172L8.43453 1.91956C9.22701 0.978906 10.7474 1.74955 10.458 2.94495L9.50874 6.86097H12.0175L12.956 2.98987L12.7773 3.17933C12.5246 3.44588 12.1034 3.45737 11.8369 3.20472C11.5706 2.95204 11.5599 2.53172 11.8125 2.26527L12.4169 1.62659L12.496 1.55042Z'};
  const tierBolt = tier => tier==='ultrafast' ? ultraBolt : tier==='priority' || tier==='fast' ? fastBolt : null;
  const speedIcon = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const speedPath = document.createElementNS(speedIcon.namespaceURI,'path');
  speedIcon.setAttribute('data-galaxy-ms-speed-icon','');
  speedIcon.setAttribute('aria-hidden','true');
  speedIcon.setAttribute('focusable','false');
  speedPath.setAttribute('fill','currentColor');
  speedIcon.append(speedPath);
  let renderedBolt = null;
  function showSpeed(tier) {
    const bolt=tierBolt(tier);
    if (!bolt) { speedIcon.remove(); return; }
    if (bolt!==renderedBolt) {
      speedIcon.setAttribute('viewBox',bolt.viewBox);
      speedPath.setAttribute('d',bolt.path);
      renderedBolt=bolt;
    }
    if (speedIcon.parentNode!==anchor) anchor.prepend(speedIcon);
  }
  const effortLabel=tag('span');
  effortLabel.setAttribute('data-galaxy-ms-effort','');
  effortLabel.setAttribute('aria-hidden','true');
  function showEffort(text) {
    if (!text) { effortLabel.remove(); return; }
    if (effortLabel.textContent!==text) effortLabel.textContent=text;
    if (effortLabel.parentNode!==anchor) anchor.append(effortLabel);
  }
  function blocked(p) { return p.disabled || p.daybreak?.isSaving || p.daybreak?.disabled || p.menuFooter != null; }
  let copy, priceLabels = new WeakMap();
  const currencyNumber = new Intl.NumberFormat('en-US',{maximumFractionDigits:12});
  function priceInfo(id) {
    const price = prices.find(row=>row.modelName.toLowerCase()===id.toLowerCase()) || prices.find(row=>row.modelName==='*');
    if (!price) return copy.noPrice;
    if (priceLabels.has(price)) return priceLabels.get(price);
    const amount = n => '$' + currencyNumber.format(n);
    const label = (price.modelName === '*' ? copy.defaultPrice + ' · ' : '') +
      `${copy.input} ${amount(price.inputPerMillion)} · ${copy.cachedInput} ${amount(price.cachedInputPerMillion)} · ${copy.output} ${amount(price.outputPerMillion)} / 1M`;
    priceLabels.set(price,label);return label;
  }
  function tag(name, cls, value) {
    const el = document.createElement(name);
    if (cls) el.className = cls;
    if (value != null) el.textContent = value;
    return el;
  }
  function button(key,value,text,selected,disabled) {
    const b = tag('button','',text); b.type='button'; b.dataset[key]=value;
    b.setAttribute('aria-pressed',String(selected)); b.disabled=Boolean(disabled);
    return b;
  }
  for (const family of families) {
    const b = button('family',family,null,false,false);
    const icon = tag('i'); icon.dataset.celestial=family; icon.setAttribute('aria-hidden','true');
    const caption=tag('span','galaxy-ms-caption',family);
    b.append(icon,caption); nav.append(b);
  }
  const otherCaption = nav.lastElementChild.lastElementChild;
  function syncLanguage() {
    // Codex publishes its resolved language, including overrides, on the document.
    const locale = document.documentElement.lang.trim() || navigator.language || '';
    const language = /^zh(?:[-_]|$)/i.test(locale) ? 'zh' : 'en';
    if (copy === messages[language]) return;
    copy = messages[language];
    priceLabels = new WeakMap();
    signature = listSignature = '';
    panel.lang = language === 'zh' ? 'zh-Hans' : 'en';
    panel.setAttribute('aria-label',copy.selectModel);
    closeButton.setAttribute('aria-label',copy.close);
    closeButton.title=copy.closeTitle;
    nav.setAttribute('aria-label',copy.families);
    list.setAttribute('aria-label',copy.models);
    segments.setAttribute('aria-label',copy.speedMode);
    range.setAttribute('aria-label',copy.reasoningEffort);
    speedRow.firstElementChild.textContent=copy.speed;
    effortRow.firstElementChild.textContent=copy.reasoning;
    otherCaption.textContent=copy.other;
  }
  function applyArtwork(images) {
    // Parse the HD URLs once on the five persistent icons. Family color changes
    // then inherit only small values instead of resolving megabytes of CSS tokens.
    for (const b of nav.children) {
      const key=b.dataset.family.toLowerCase();
      b.firstElementChild.style.backgroundImage='url("'+images[key]+'")';
    }
    if (typeof images.starField==='string' && images.starField.startsWith('data:image/webp;base64,'))
      panel.querySelector('.galaxy-ms-star-field').style.borderImageSource='url("'+images.starField+'")';
    panel.dataset.hd='true';spin.setArtwork(images);
  }
  function displayModel(p, choices) {
    if (pending && !pending.sawTarget && pending.from===p.model && pending.id!==p.model) {
      const target=pending.nextFamily ? latestInFamily(choices,pending.nextFamily) :
        choices.find(o=>o.model.model===pending.id)?.model;
      if (target) return target;
    }
    return current(p);
  }
  // Catalog tiers are a display preview. Only speeds(p) can authorize a tier write.
  function previewSpeeds(p,model) {
    return model.model!==p.model || Boolean(p.serviceTierOptionsLoading && (pending?.id===p.model || typeof p.onSelectServiceTier==='function'));
  }
  function controlOperation(p,model) {
    return pending?.id===model.model && !pending.nextFamily &&
      (p.model===pending.id || (!pending.sawTarget && p.model===pending.from)) ? pending : null;
  }
  function syncButtons(parent,key,options,selected,locked) {
    for (const [i,[value,label]] of options.entries()) {
      let b=parent.children[i];
      if (b?.dataset[key]!==value) {
        const next=Array.from(parent.children).find(el=>el.dataset[key]===value) || button(key,value,label,false,locked);
        parent.insertBefore(next,b || null);b=next;
      }
      if (b.textContent!==label) b.textContent=label;
      const pressed=String(value===selected);
      if (b.getAttribute('aria-pressed')!==pressed) b.setAttribute('aria-pressed',pressed);
      if (b.disabled!==locked) b.disabled=locked;
    }
    while (parent.children.length>options.length) parent.lastElementChild.remove();
  }
  function draw(p, choices) {
    const model=displayModel(p,choices), levels=efforts(model);
    const op=controlOperation(p,model), previewTiers=previewSpeeds(p,model);
    const tiers=previewTiers ? tierList(model)?.options || empty : speeds(p);
    const actualTier=p.selectedServiceTier ?? null;
    const manual=op?.manualTier===undefined ? null : tiers.find(t=>tierID(t.value)===op.manualTier);
    // Once submitted, keep the native selection authoritative. Mark the
    // clicked option separately until the native props acknowledge it.
    const selectedTier=(manual && op.sentTier!==op.manualTier ? manual : null) || tiers.find(t=>tierID(t.value)===tierID(actualTier));
    const tier=selectedTier ? selectedTier.value ?? '' : undefined;
    const tierBusy=previewTiers || Boolean(manual && tierID(manual.value)!==tierID(actualTier));
    const effort=levels.includes(op?.effort) ? op.effort : modelEffort(p,model);
    const switching = !!pending && pending.id !== p.model;
    const modelLocked = Boolean(blocked(p) || p.modelOptionsDisabled);
    const effortLocked = Boolean(blocked(p) || p.reasoningEffortDisabled || (switching && !op));
    const tierLocked = Boolean(blocked(p) || (switching && !op));
    const rows = choices.map(o => {
      const m=o.model, id=m.model;
      return {id, name:m.displayName || id, family:familyOfModel(m), disabled:o.disabledReason != null || modelLocked,
        window:m.contextWindow || windows[id.toLowerCase()], price:priceInfo(id)};
    });
    const present=new Set(rows.map(m=>m.family));
    if (!present.has(modelFamily)) {
      const active=familyOfModel(model);
      modelFamily=present.has(active) ? active : rows[0]?.family || active;
    }
    const key = JSON.stringify([rows,modelFamily,model.model,effort,tier,tierBusy,manual?.value,previewTiers,levels,
      tiers.map(t=>[t.value,speedName(t)]),effortLocked,tierLocked,Boolean(blocked(p)),switching]);
    if (signature === key) return;
    signature = key;drawnModel=model.model;
    const focus = panel.contains(document.activeElement) ? document.activeElement : null;
    const focusKey = focus?.dataset ? Object.entries(focus.dataset)[0] : null;
    const moving=panel.dataset.family!==modelFamily;
    if(moving)panel.dataset.family=modelFamily;
    const visible=[];
    for (const b of nav.children) {
      const family=b.dataset.family;
      b.hidden=family===otherFamily && !present.has(family);
      if(b.hidden)delete b.dataset.slot;else visible.push(b);
      b.setAttribute('aria-pressed',String(!b.hidden && family===modelFamily));
      b.disabled=!present.has(family);
    }
    orbit.layoutFamilies(visible,modelFamily);
    if(moving)spin.orbitChanged();
    const visibleRows=rows.filter(m=>m.family===modelFamily), rowKey=JSON.stringify(visibleRows);
    if (rowKey!==listSignature) {
      listSignature=rowKey;
      const scroll=list.scrollTop;
      list.replaceChildren(...visibleRows.map(m => {
        const b=button('modelId',m.id,null,false,m.disabled);
        const text=tag('span'), price=tag('span','galaxy-ms-price',m.price);
        price.title=copy.priceTitle;
        text.append(tag('span','galaxy-ms-name',m.name),price);
        const check=tag('span','galaxy-ms-check','');
        check.setAttribute('aria-hidden','true'); b.append(check,text);
        if (m.window > 0) {
          const ctx=tag('span','galaxy-ms-window',m.window>=1000 ? Number((m.window/1000).toFixed(1))+'K' : m.window);
          ctx.append(tag('small','',` ${copy.context}`));
          ctx.title=`${copy.contextWindow} · ${m.window.toLocaleString(panel.lang)} tokens`; b.append(ctx);
        }
        return b;
      }));
      list.scrollTop=scroll;orbit.queueLinks();
    }
    for (const [i,m] of visibleRows.entries()) {
      const b=list.children[i], selected=m.id===model.model, locked=m.disabled || switching;
      if (b.getAttribute('aria-pressed')!==String(selected)) {
        b.setAttribute('aria-pressed',String(selected));b.firstElementChild.textContent=selected ? '✓' : '';
      }
      if (b.disabled!==locked) b.disabled=locked;
    }
    speedRow.hidden = !tiers.length;
    speedRow.setAttribute('aria-busy',String(tierBusy));
    speedRow.title=tierBusy ? copy.syncingSpeed : '';
    syncButtons(segments,'tier',tiers.map(t=>[t.value ?? '',speedName(t)]),tier,tierLocked);
    for (const b of segments.children) b.toggleAttribute('data-tier-pending',Boolean(manual && tierBusy && tierID(b.dataset.tier || null)===op.manualTier));
    currentEfforts=levels;
    effortRow.hidden=!levels.length;
    range.max=String(Math.max(0,levels.length-1));
    range.value=String(Math.max(0,levels.indexOf(effort)));
    paintRange();
    range.disabled=effortLocked || levels.length<2;
    range.style.setProperty('--galaxy-ms-step-width',100/Math.max(1,levels.length)+'%');
    syncButtons(ticks,'effort',levels.map(e=>[e,effortName(e)]),levels[range.value],effortLocked);
    if (focus && !focus.isConnected && focusKey) {
      [...panel.querySelectorAll('button')].find(b=>b.dataset[focusKey[0]]===focusKey[1] && !b.disabled)?.focus({preventScroll:true});
    }
  }
  function switchFamily(family) {
    if(!panel.isConnected || !families.includes(family) || family===modelFamily)return;
    const p=validProps();
    if(!p || blocked(p))return;
    const choices=models(p), target=latestInFamily(choices,family);
    // Preview immediately. Serialize native writes and retain only the last user intent.
    if(pending && pending.id!==p.model) {
      pending.nextFamily=target && target.model!==pending.id && !p.modelOptionsDisabled ? family : null;
      pending.preview=family;
    } else {
      if(pending){pending.nextFamily=null;pending.preview=null;}
      if(target && !p.modelOptionsDisabled && target.model!==p.model)select(p,target.model);
    }
    if(!panel.isConnected)return; // Codex can veto a model change and close the picker.
    modelFamily=family;draw(nativeProps(anchor) || p,choices);list.scrollTop=0;orbit.queueLinks();
  }
  function clearPending() {
    if (!pending) return;
    for (const timer of pending.timers) clearTimeout(timer);
    pending=null;
  }
  function beginSelection(p, id) {
    clearPending();
    const op={id, from:p.model, page:activeRoot(), session:sessionKey(), sawTarget:false, timers:[]};
    pending=op;armSelection(op);return op;
  }
  function armSelection(op) {
    for (const timer of op.timers) clearTimeout(timer);
    op.timers.length=0;
    // Bounded reads cover native commits without DOM mutations, including
    // late changes after an optimistic native acknowledgement.
    for (const delay of [120,450,1200,3000,6000]) {
      op.timers.push(setTimeout(()=>{
        if (pending!==op) return;
        refresh();
        if (delay===6000 && pending===op) {
          if (!op.sawTarget) modelFamily=null;
          clearPending();schedule();
        }
      },delay));
    }
  }
  function finishSelection(p) {
    const op=pending;
    if (!op) return;
    if (p.model!==op.id) {
      if (op.sawTarget || p.model!==op.from) clearPending();
      return;
    }
    op.sawTarget=true;
    if (op.nextFamily && panel.isConnected) {
      const next=latestInFamily(models(p),op.nextFamily);
      op.nextFamily=null;
      if (next && next.model!==p.model && !p.modelOptionsDisabled) {
        select(p,next.model);
        return;
      }
    }
    // A speed callback has no model argument. Deliver local choices only once
    // this session's native props belong to the requested model.
    if (p.reasoningEffort===op.effortSent) op.effortSent=undefined;
    if (op.effort!==undefined && op.effortSent===undefined) {
      if (op.effort===p.reasoningEffort || p.reasoningEffortDisabled || !efforts(current(p)).includes(op.effort)) {
        op.effort=undefined;
      } else {
        op.effortSent=op.effort;
        if (!select(p,op.id,op.effort)) op.effort=op.effortSent=undefined;
        return;
      }
    }
    if (p.serviceTierOptionsLoading) return;
    // The native callback can finish asynchronously without changing the
    // trigger's DOM. Keep observing after a manual click, but never retry it.
    if (op.manualTier!==undefined) {
      const requested=op.manualTier, actual=tierID(p.selectedServiceTier);
      const choice=speeds(p).find(t=>tierID(t.value)===requested);
      if (choice && op.sentTier!==requested && (requested!==actual || op.sentTier!==undefined)) {
        op.sentTier=requested;op.observeTier=true;
        p.onSelectServiceTier(choice.value);schedule();return;
      }
      if (choice && requested!==actual) return;
      op.manualTier=op.sentTier=undefined;
    }
    if (op.effort===undefined && !op.observeTier) clearPending();
  }
  // The native confirmation is rendered in a portal outside the picker.
  const modalSelector = 'dialog[open],.codex-dialog[data-state="open"],[role="alertdialog"],[role="dialog"][aria-modal="true"]';
  function visibleModal(node) {
    return node.matches(modalSelector) && !node.closest('[hidden],[inert],[aria-hidden="true"],[data-state="closed"],[data-app-shell-active-page="false"]') &&
      node.getClientRects().length > 0 && getComputedStyle(node).visibility === 'visible';
  }
  function containsModal(root) {
    if (root.nodeType === 1 && visibleModal(root)) return true;
    return Array.from(root.querySelectorAll(modalSelector)).some(visibleModal);
  }
  function yieldToModal() {
    clearPending();
    close(); // Keep native autofocus and the confirmation's Escape handler in control.
  }
  function onModalFocus(event) {
    const modal = event.target.closest?.(modalSelector);
    if (modal && visibleModal(modal)) yieldToModal();
  }
  // Radix hides background siblings for modal dialogs. Also recognize new
  // body portals that mount without autofocus. No transcript subtree observer.
  const modalChanges = new MutationObserver(records => {
    if (panel.inert || panel.getAttribute('aria-hidden') === 'true' ||
        records.some(record => Array.from(record.addedNodes).some(node =>
          node.nodeType === 1 && node !== panel && containsModal(node)))) yieldToModal();
  });
  function close(restoreFocus=false) {
    modalChanges.disconnect();
    document.removeEventListener('focusin',onModalFocus,true);
    if (pending) {pending.nextFamily=null;pending.preview=null;}
    window.removeEventListener('keydown',dismissOnEscape,true);
    spin.detach(); panel.remove(); orbit.detach(); signature=''; modelFamily=null; openedIn=null;
    if (savedExpanded!==undefined && anchor?.getAttribute('aria-expanded')==='true' && !nativeProps(anchor)?.open) {
      if (savedExpanded===null) anchor.removeAttribute('aria-expanded'); else anchor.setAttribute('aria-expanded',savedExpanded);
    }
    savedExpanded=undefined;
    if (restoreFocus && anchor?.isConnected) anchor.focus({preventScroll:true});
  }
  function undecorate() {
    if (!anchor) return;
    speedIcon.remove();
    effortLabel.remove();
    delete anchor.dataset.galaxyMsLabel; delete anchor.dataset.galaxyMsFamily;
    if (managedLabel && anchor.getAttribute('aria-label')===managedLabel) {
      if (savedLabel==null) anchor.removeAttribute('aria-label'); else anchor.setAttribute('aria-label',savedLabel);
    }
    managedLabel=undefined;
  }
  function refresh() {
    if (state.disposed) return;
    syncLanguage();
    const root=activeRoot();
    if (pending && (pending.page!==root || pending.session!==sessionKey())) clearPending();
    const node=anchor?.isConnected && root.contains(anchor) && anchor.matches(selector) ? anchor : root.querySelector(selector);
    if (node!==anchor) {
      close(); undecorate(); nativeChanges.disconnect(); anchor=node; lastModel=null;
      if (node) nativeChanges.observe(node,{childList:true,subtree:true,characterData:true,attributes:true,
        attributeFilter:['data-selected-reasoning-effort','data-model-selection-label','disabled','aria-disabled','data-state','d']});
    }
    if (!anchor) return;
    if (openedIn && openedIn!==sessionKey()) close();
    const p=nativeProps(anchor);
    if (!p || !p.models.length || !p.model || p.open || blocked(p) || anchor.closest('[data-app-shell-active-page="false"]')) {
      if (p?.open || anchor.closest('[data-app-shell-active-page="false"]')) clearPending();
      close(); undecorate(); return;
    }
    const m=current(p), info=identify(m);
    if (anchor.dataset.galaxyMsLabel!==info.label) anchor.dataset.galaxyMsLabel=info.label;
    if (anchor.dataset.galaxyMsFamily!==info.family) anchor.dataset.galaxyMsFamily=info.family;
    showSpeed(p.selectedServiceTier);
    // The panel can preview a queued choice. The composer follows the committed model.
    const effort=effortName(modelEffort(p,m));
    showEffort(effort);
    const label=copy.selectModel+' · '+(m.displayName || m.model)+
      (effort ? ' · '+copy.reasoningEffort+' '+effort : '')+
      (p.selectedServiceTier===undefined ? '' : ' · '+speedName({value:p.selectedServiceTier}));
    if (anchor.getAttribute('aria-label')!==label) {
      if (anchor.getAttribute('aria-label')!==managedLabel) savedLabel=anchor.getAttribute('aria-label');
      managedLabel=label; anchor.setAttribute('aria-label',label);
    }
    if (lastModel!==p.model) {
      lastModel=p.model;
      modelFamily=(pending?.id===p.model && pending.preview) || info.family;
    }
    finishSelection(p);
    if (panel.isConnected) { draw(p,models(p)); orbit.place(); }
  }
  function schedule() {
    if (!frame && !state.disposed) frame=requestAnimationFrame(()=>{frame=0;refresh();});
  }
  const nativeChanges=new MutationObserver(schedule);
  const languageChanges=new MutationObserver(schedule);
  function open(pointer=false) {
    refresh();
    const p=nativeProps(anchor);
    if (!anchor || !p || p.open || p.disabled || anchor.disabled || !models(p).length) return false;
    if (containsModal(document)) return false;
    if (panel.isConnected) return true;
    openedIn=sessionKey(); modelFamily=identify(current(p)).family;
    savedExpanded=anchor.getAttribute('aria-expanded'); anchor.setAttribute('aria-expanded','true');
    if(artwork){
      // The launcher has exited. Activate the embedded HD images just once, on first open.
      applyArtwork(artwork);artwork=null;
    }
    panel.toggleAttribute('data-pointer-open',pointer);
    document.body.append(panel);
    modalChanges.observe(document.body,{childList:true});
    modalChanges.observe(panel,{attributes:true,attributeFilter:['aria-hidden','inert']});
    document.addEventListener('focusin',onModalFocus,true);
    window.addEventListener('keydown',dismissOnEscape,true);
    draw(p,models(p)); orbit.attach(anchor);
    (list.querySelector('[aria-pressed=true]:enabled') || nav.querySelector('[aria-pressed=true]') || panel.querySelector('button')).focus({preventScroll:true});
    return true;
  }
  function select(p,id,requestedEffort) {
    if ((pending && pending.id!==p.model) || blocked(p)) return;
    const option=models(p).find(o=>o.model.model===id);
    if (!option || option.disabledReason!=null) return;
    const changed=id!==p.model, levels=efforts(option.model);
    if (requestedEffort==null ? p.modelOptionsDisabled : p.reasoningEffortDisabled) return;
    if (!changed && requestedEffort==null) return;
    const effort=requestedEffort ?? (levels.includes(p.reasoningEffort) ? p.reasoningEffort : option.model.defaultReasoningEffort);
    if ((effort!=null && levels.length && !levels.includes(effort)) || (!changed && p.reasoningEffort===effort)) return;
    if (p.onBeforeSelectModel?.(id)===false) { close();return; }
    if (changed) beginSelection(p,id);
    try {
      p.onSelectModel(id,effort);
      if (changed) p.onSelectModelOption?.();
    } catch (err) { clearPending();throw err; }
    schedule();return true;
  }
  function chooseControl(p,kind,value) {
    if (!p || blocked(p)) return;
    const choices=models(p), model=displayModel(p,choices);
    let op=controlOperation(p,model);
    if (drawnModel!==model.model || pending?.nextFamily || (pending && pending.id!==p.model && !op)) return;
    if (kind==='effort') {
      if (p.reasoningEffortDisabled || !efforts(model).includes(value)) return;
      if (!op) {select(p,p.model,value);return;}
      op.effort=value;
    } else {
      const options=previewSpeeds(p,model) ? tierList(model)?.options || empty : speeds(p);
      const choice=options.find(t=>(t.value ?? '')===value);
      if (!choice) return;
      const requested=tierID(choice.value);
      if (!op && !p.serviceTierOptionsLoading && requested===tierID(p.selectedServiceTier)) return;
      if (!op) op=beginSelection(p,model.model);
      else {
        if (op.manualTier===requested) {
          if (op.sentTier!==requested || requested===tierID(p.selectedServiceTier)) return;
          // A new explicit click may retry a selection the host has not applied.
          // Timer and mutation callbacks never reset sentTier to retry a write.
          op.sentTier=undefined;
        }
        if (!p.serviceTierOptionsLoading && model.model===p.model && op.manualTier===undefined && requested===tierID(p.selectedServiceTier)) return;
        armSelection(op);
      }
      op.manualTier=requested;
    }
    draw(p,choices);
    if (p.model===op.id) finishSelection(p);
    schedule();
  }
  function validProps() {
    if (!anchor?.isConnected || !activeRoot().contains(anchor) || openedIn!==sessionKey()) {close();clearPending();return null;}
    if (pending && (pending.page!==activeRoot() || pending.session!==openedIn)) clearPending();
    const p=nativeProps(anchor);
    if (!p || p.open || p.disabled) {close();return null;}
    return p;
  }
  listen(panel,'keydown',()=>panel.removeAttribute('data-pointer-open'));
  listen(panel,'click',e=>{
    const b=e.target.closest('button'); if (!b) {
      if(!e.target.closest('.galaxy-ms-controls,.galaxy-ms-models'))close(true);
      return;
    }
    if(b.disabled)return;
    if (b.matches('.galaxy-ms-close')) { close(true);return; }
    if (b.dataset.family) {switchFamily(b.dataset.family);return;}
    const p=validProps(); if(!p)return;
    if (b.dataset.modelId) {
      select(p,b.dataset.modelId);
      if (panel.isConnected) {
        const next=nativeProps(anchor) || p;
        draw(next,models(next));
      }
    }
    else if (b.hasAttribute('data-tier')) chooseControl(p,'tier',b.dataset.tier);
    else if (b.dataset.effort) chooseControl(p,'effort',b.dataset.effort);
  });
  listen(range,'change',()=>chooseControl(validProps(),'effort',currentEfforts[range.value]));
  function paintRange() {
    const total=Math.max(1,currentEfforts.length-1);
    range.style.setProperty('--galaxy-ms-fill',100 * Number(range.value)/total+'%');
    range.setAttribute('aria-valuetext',effortName(currentEfforts[range.value]));
  }
  listen(range,'input',paintRange);
  function hit(e) {
    return anchor && e.target.closest?.(selector)===anchor && anchor.dataset.galaxyMsLabel && !anchor.disabled &&
      anchor.getAttribute('aria-disabled')!=='true' && !e.altKey && !e.ctrlKey && !e.metaKey;
  }
  function intercept(e) { e.preventDefault();e.stopImmediatePropagation(); }
  // Receive Esc before document-level composer shortcuts, even if focus has left the panel.
  function dismissOnEscape(e) {
    if(!panel.isConnected || e.key!=='Escape' || e.isComposing)return;
    intercept(e);
    close(true);
  }
  for (const type of ['pointerdown','mousedown','click']) listen(document,type,e=>{
    if (e.button!==0) return;
    if (hit(e)) {
      if (type==='click') {
        if (panel.isConnected) close(true); else if (!open(true)) return;
      }
      intercept(e);
    } else if (type==='pointerdown' && panel.isConnected && !panel.contains(e.target)) close();
  },true);
  listen(document,'keydown',e=>{
    if(hit(e) && ['Enter',' ','ArrowDown'].includes(e.key)) {
      if(panel.isConnected) close(true); else if(!open())return;
      intercept(e);
    }
  },true);
  listen(window,'resize',orbit.place);
  listen(window,'languagechange',schedule);
  listen(document,'scroll',e=>{if(panel.isConnected && !panel.contains(e.target))orbit.place();},true);
  const mutations=new MutationObserver(records=>{
    if (!anchor?.isConnected) {
      // Only mounting/replacement can supply a missing trigger. Ignore transcript churn.
      if (anchor || records.some(r=>r.type==='attributes' || (!r.target.closest?.('[data-turn-key]') &&
          [...r.addedNodes].some(n=>n.nodeType===1 && (n.matches(selector)||n.querySelector(selector)))))) schedule();
    } else if (records.some(r=>r.type==='attributes' && (r.attributeName==='data-app-shell-active-page' || pending || panel.isConnected))) schedule();
  });
  const state = window[GLOBAL] = {
    version, disposed:false, get anchor(){return anchor;}, get isOpen(){return panel.isConnected;},
    setMetadata(next){windows=next.windows;prices=next.prices;schedule();},
    dispose(){
      this.disposed=true;clearPending();cancelAnimationFrame(frame);lifetime.abort();mutations.disconnect();
      languageChanges.disconnect();nativeChanges.disconnect();close();spin.dispose();undecorate();style.remove();anchor=null;
      if(window[GLOBAL]===this)delete window[GLOBAL];
    }
  };
  mutations.observe(document.documentElement,{childList:true,subtree:true,attributes:true,
    attributeFilter:['data-app-shell-active-page','data-above-composer-conversation-id','data-request-user-input-auto-resolution-conversation-id']});
  languageChanges.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  refresh();
}
