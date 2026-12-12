// Deliver both views once so the picker can switch after the launcher disconnects.
import { readFile } from 'node:fs/promises';
import { thumbnails, full } from './artwork.mjs';
import { createGlobeSpin } from './globe-spin.mjs';
import { createOrbitPaths } from './ui/orbit.mjs';
import { createGalaxyRenderer } from './ui/galaxy.mjs';
import { createModelScene } from './ui/scene.mjs';
import { createModelOrbit } from './ui/stage.mjs';
import { committedFiber, watchCodexMode } from './ui/mode.mjs';
import { installModelSelector } from './ui/picker.mjs';

export const VERSION = '1.3.0';

export function isChatPage(href) {
  try {
    const u = new URL(href);
    return u.protocol === 'app:' && u.host === '-' && !u.username && !u.password &&
      u.pathname === '/index.html' && !u.hash &&
      ['', '?desktopSwitch=1', '?restoreLastRoute=1', '?restoreLastRoute=on-focus'].includes(u.search);
  } catch { return false; }
}

export function selectorType(value='2d') {
  const type=value.toUpperCase();
  if (type!=='2D' && type!=='3D') throw Error('Expected a selector type of 2d or 3d.');
  return type;
}

const [composer, orbit, scene] = await Promise.all(['composer','picker','scene'].map(name =>
  readFile(new URL('./ui/'+name+'.css',import.meta.url),'utf8')));

export function makePageScript(prices, windows, maps = {}, type) {
  const initialView=type==null ? null : selectorType(type);
  const css=composer.replace('__THUMBS__',thumbnails);
  const config=JSON.stringify({prices,windows,initialView,fallbackView:'2D',css,views:{'2D':orbit,'3D':scene}});
  const renderers=[createGlobeSpin,createOrbitPaths,createGalaxyRenderer,createModelScene];
  const artwork={...full,...maps};
  return `(async () => {
    const eligible = () => window === window.top && (${isChatPage})(location.href);
    if (!eligible()) return false;
    if (document.readyState === 'loading')
      await new Promise(resolve => document.addEventListener('DOMContentLoaded',resolve,{once:true}));
    if (!eligible() || !document.body) return false;
    ${[committedFiber,watchCodexMode,...renderers,createModelOrbit,installModelSelector].join('\n')}
    return (${mount})(${JSON.stringify(VERSION)}, ${config}, ${JSON.stringify(artwork)});
  })()`;
}

function mount(version, config, artwork) {
  const previous=window.__galaxyModelSelector;
  if (previous?.version===version && !previous.disposed) {
    previous.setMetadata(config);
    return true;
  }
  previous?.dispose();
  let picker=null, stop=null, codexMode=false, disposed=false;
  const host=window.__galaxyModelSelector={
    version,
    get style(){return picker?.style ?? config.initialView ?? config.fallbackView;},
    get disposed(){return disposed;},
    get codexMode(){return codexMode;},
    get anchor(){return picker?.anchor ?? null;},
    get isOpen(){return picker?.isOpen ?? false;},
    setMetadata(next){
      config.prices=next.prices;config.windows=next.windows;
      picker?.setMetadata(next);
    },
    check(context){
      return picker?.check(context) ?? {status:'skipped',summary:'Codex mode is inactive',details:[]};
    },
    dispose(){
      if (disposed) return;
      disposed=true;codexMode=false;
      stop?.();stop=null;picker?.dispose();picker=null;
      if (window.__galaxyModelSelector===host) delete window.__galaxyModelSelector;
    }
  };
  try {
    stop=watchCodexMode(enabled=>{
      codexMode=enabled;
      if (enabled) picker=installModelSelector(host,config,artwork);
      else {picker?.dispose();picker=null;}
    });
  } catch (error) {
    host.dispose();
    throw error;
  }
  return window.__galaxyModelSelector===host && !host.disposed;
}
