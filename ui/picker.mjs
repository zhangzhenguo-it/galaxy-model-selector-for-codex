// The launcher has disconnected. All textures and prices are local to this document.
export function installModelSelector(host, config, artwork) {
  // Compact local Work composers can place their reasoning trigger outside the Code
  // composer root. Its committed models/onSelectModel props still own all writes.
  const localRoute = ':is([data-rail-home-surface="local-thread"],[data-rail-home-surface="client-local-thread"])';
  const selector = ':is([data-codex-composer-root] button[data-composer-navigation-target="reasoning"],button[data-codex-intelligence-trigger],'
    + localRoute + ' button[data-composer-navigation-target="reasoning"]):not([data-chatgpt-composer] *,[data-rail-home-surface="chatgpt-thread"] *,[data-app-shell-focus-area="right-panel"] *,[data-app-shell-active-page="false"] *)';
  const otherFamily = 'Other';
  const namedFamilies = ['Sol', 'Astra', 'Terra', 'Luna'];
  const families = [...namedFamilies, otherFamily];
  const messages = {
    zh: {
      selectModel:'选择模型', close:'关闭星轨', closeTitle:'关闭 (Esc)', families:'模型系列', models:'可用模型', other:'其他',
      galaxy:'模型星系', view:'星系视图', flat:'2D 星轨', spatial:'3D 星系', navigate:'左右拖动或用方向键切换系列',
      speed:'速度', speedMode:'速度模式', reasoning:'推理强度', reasoningEffort:'推理强度', syncingSpeed:'正在与 Codex 同步速度档位',
      speeds:{standard:'标准', priority:'快速', ultrafast:'极速'},
      efforts:{none:'无', minimal:'最低', low:'低', medium:'中', high:'高', xhigh:'极高', max:'最高', ultra:'Ultra', persistent:'持续'},
      noPrice:'未配置定价', defaultPrice:'默认', input:'输入', cachedInput:'缓存', output:'输出',
      priceTitle:'美元 / 百万 Token（输入、缓存输入、输出基础价）', context:'上下文', contextWindow:'上下文窗口'
    },
    en: {
      selectModel:'Select model', close:'Close model selector', closeTitle:'Close (Esc)', families:'Model families', models:'Available models', other:'Other',
      galaxy:'Model galaxy', view:'Galaxy view', flat:'2D orbit', spatial:'3D galaxy', navigate:'Drag or use the arrow keys to switch families',
      speed:'Speed', speedMode:'Speed mode', reasoning:'Reasoning', reasoningEffort:'Reasoning effort', syncingSpeed:'Syncing speed with Codex',
      speeds:{standard:'Standard', priority:'Fast', ultrafast:'Ultrafast'},
      efforts:{none:'None', minimal:'Minimal', low:'Low', medium:'Medium', high:'High', xhigh:'XHigh', max:'Max', ultra:'Ultra', persistent:'Persistent'},
      noPrice:'No pricing configured', defaultPrice:'Default', input:'Input', cachedInput:'Cached', output:'Output',
      priceTitle:'Base prices in USD per million tokens (input, cached input, output)', context:'Context', contextWindow:'Context window'
    }
  };
  const panel = document.createElement('section');
  panel.id = 'galaxy-model-selector';
  const viewKey='galaxyModelSelector.view';
  let preferred=config.initialView;
  if(!preferred) {
    try { preferred=localStorage.getItem(viewKey); } catch {}
  }
  panel.dataset.view = preferred==='2D' || preferred==='3D' ? preferred : config.fallbackView;
  panel.setAttribute('role','dialog');
  panel.setAttribute('data-codex-escape-boundary','');
  panel.innerHTML = `<div class="galaxy-ms-tools">
      <div class="galaxy-ms-views" role="group">
        <button type="button" data-view-mode="2D">2D</button>
        <button type="button" data-view-mode="3D">3D</button>
      </div>
      <button type="button" class="galaxy-ms-close">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m6 6 12 12M6 18 18 6"/></svg>
      </button>
    </div>
    <div class="galaxy-ms-models" role="group"></div>
    <div class="galaxy-ms-controls"><div class="galaxy-ms-setting" data-speed><span></span><div class="galaxy-ms-segments" role="group"></div></div>
    <div class="galaxy-ms-effort"><span></span><div class="galaxy-ms-scale"><input type="range" class="galaxy-ms-range" min="0" step="1"><div class="galaxy-ms-ticks"></div></div></div></div>`;
  const viewButtons=panel.querySelector('.galaxy-ms-views');
  const list=panel.querySelector('.galaxy-ms-models'), controls=panel.querySelector('.galaxy-ms-controls');
  const segments = panel.querySelector('.galaxy-ms-segments'), ticks = panel.querySelector('.galaxy-ms-ticks');
  const range = panel.querySelector('input'), speedRow = panel.querySelector('[data-speed]');
  const closeButton = panel.querySelector('.galaxy-ms-close'), effortRow = panel.querySelector('.galaxy-ms-effort');
  const style = document.createElement('style'), viewStyle = document.createElement('style');
  style.textContent = config.css;
  (document.head || document.documentElement).append(style,viewStyle);
  const lifetime = new AbortController();
  const listen = (node, type, callback, capture = false) =>
    node.addEventListener(type, callback, {capture, signal:lifetime.signal});
  let anchor = null, modelFamily = null, savedLabel, savedExpanded, managedLabel, frame = 0;
  let prices = indexPrices(config.prices), windows = config.windows, currentEfforts = [];
  let signature = '', listSignature = '', drawnModel = null, pending = null, openedIn = null, lastModel = null;
  const activeRoot = () => document.querySelector('[data-app-shell-active-page="true"][data-rail-home-surface]') || document.querySelector('[data-app-shell-active-page="true"]') || document;
  function sessionKey(root=activeRoot()) {
    const thread = root.querySelector('[data-above-composer-conversation-id],[data-request-user-input-auto-resolution-conversation-id],[data-response-annotation-conversation]');
    return thread?.getAttribute('data-above-composer-conversation-id') || thread?.getAttribute('data-request-user-input-auto-resolution-conversation-id') || thread?.getAttribute('data-response-annotation-conversation') || location.pathname;
  }
  function nativePickerFiber(node) {
    if (!node?.matches(selector)) return null;
    let fiber=committedFiber(node);
    for (let i=0; fiber && i<120; i++,fiber=fiber.return) {
      const p = fiber.memoizedProps;
      if (Array.isArray(p?.models) && typeof p.onSelectModel === 'function') return fiber;
    }
    return null;
  }
  const nativeProps=node=>nativePickerFiber(node)?.memoizedProps;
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
  const effortOrder=['none','minimal','low','medium','high','xhigh','max','ultra','persistent'];
  const nativeEffort=p=>p.reasoningEffort ?? anchor?.dataset.selectedReasoningEffort;
  function compatibleEffort(model,wanted) {
    const levels=efforts(model);
    if (levels.includes(wanted)) return wanted;
    const rank=effortOrder.indexOf(wanted);
    // Do not depend on the host's display order. Prefer the lower level on a tie.
    if (rank>=0) {
      for (let d=1;d<effortOrder.length;d++) {
        if (levels.includes(effortOrder[rank-d])) return effortOrder[rank-d];
        if (levels.includes(effortOrder[rank+d])) return effortOrder[rank+d];
      }
    }
    return !levels.length || levels.includes(model.defaultReasoningEffort) ? model.defaultReasoningEffort : undefined;
  }
  // Keep only the last automatic substitution, and only while the host still
  // reports exactly that result in this conversation. Never write on refresh.
  let substitution=null;
  function reconcileEffort(p) {
    if (pending?.id===p.model && pending.substitution) {
      substitution=pending.substitution;
      pending.substitution=null;
    }
    if (substitution && (substitution.id!==p.model || substitution.applied!==nativeEffort(p))) substitution=null;
  }
  function modelEffort(p,model) {
    const selected=nativeEffort(p);
    if (model.model!==p.model) return compatibleEffort(model,pending?.preferred ?? substitution?.preferred ?? selected);
    return Array.isArray(model.supportedReasoningEfforts) ? compatibleEffort(model,selected) : selected;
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
  function indexPrices(rows) {
    return new Map(rows.map(row=>[row.modelName.toLowerCase(),row]));
  }
  function priceInfo(id) {
    const price=prices.get(id.toLowerCase()) || prices.get('*');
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
  // Both views share the dialog, model rows, controls and pending native selection.
  // Build each stage on first use. A parked stage retains no textures or animation.
  const views=new Map();
  let activeView=null, nav=null, scene=null, visuals=null, orbit=null;
  function createView(mode) {
    const root=tag('div','galaxy-ms-view');
    const sky=tag('div','galaxy-ms-star-field'), stage=tag('div','galaxy-ms-stage'), nav=tag('nav');
    sky.setAttribute('aria-hidden','true');
    for (const family of families) {
      const b=button('family',family,null,false,false);
      const icon=tag('i');icon.dataset.celestial=family;icon.setAttribute('aria-hidden','true');
      b.append(icon,tag('span','galaxy-ms-caption',family));nav.append(b);
    }
    stage.append(nav,list);
    root.append(sky,stage,controls);
    panel.append(root);
    const requestMap=key=>visuals.setMap(key,artwork[key]);
    const scene=mode==='3D' ? createModelScene(panel,nav,list,listen,requestMap,requestArtwork) : null;
    const visuals=scene || createGlobeSpin(nav,listen,requestMap);
    const orbit=createModelOrbit(panel,nav,list,listen,switchFamily,()=>close(),scene);
    const view={root,sky,nav,scene,visuals,orbit,listParent:list.parentElement,controlsParent:controls.parentElement};
    views.set(mode,view);
    return view;
  }
  function localizeView() {
    if(!nav)return;
    nav.setAttribute('aria-label',copy.families);
    nav.lastElementChild.lastElementChild.textContent=copy.other;
    scene?.localize(copy);
  }
  function detachView() {
    if(!scene)visuals?.detach();
    orbit?.detach();
  }
  function mountView(mode) {
    if(activeView){
      detachView();
      activeView.root.remove();
    }
    panel.dataset.view=mode;
    viewStyle.textContent=config.views[mode];
    activeView=views.get(mode);
    if(activeView){
      activeView.listParent.append(list);
      activeView.controlsParent.append(controls);
      panel.append(activeView.root);
    } else activeView=createView(mode);
    ({nav,scene,visuals,orbit}=activeView);
    localizeView();
    for(const b of viewButtons.children){
      const selected=b.dataset.viewMode===mode;
      b.setAttribute('aria-pressed',String(selected));
      b.tabIndex=selected ? 0 : -1;
    }
    signature='';
  }
  function switchView(mode,remember=true) {
    if(mode===panel.dataset.view || !['2D','3D'].includes(mode) || !panel.isConnected)return;
    const p=validProps();if(!p)return;
    const scroll=list.scrollTop, focus=document.activeElement;
    mountView(mode);
    if(remember){
      config.initialView=mode;
      try { localStorage.setItem(viewKey,mode); } catch {}
      if(!scene)requestArtwork();
    }
    draw(p,models(p));
    if(scroll)list.scrollTop=scroll;
    orbit.attach(anchor);
    if(focus?.isConnected && panel.contains(focus) && document.activeElement!==focus)focus.focus({preventScroll:true});
  }
  listen(viewButtons,'keydown',e=>{
    if(e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    const mode=e.key==='Home' ? '2D' : e.key==='End' ? '3D' : panel.dataset.view==='2D' ? '3D' : '2D';
    switchView(mode);
    viewButtons.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  });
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
    viewButtons.setAttribute('aria-label',copy.view);
    viewButtons.firstElementChild.title=copy.flat;
    viewButtons.lastElementChild.title=copy.spatial;
    list.setAttribute('aria-label',copy.models);
    segments.setAttribute('aria-label',copy.speedMode);
    range.setAttribute('aria-label',copy.reasoningEffort);
    speedRow.firstElementChild.textContent=copy.speed;
    effortRow.firstElementChild.textContent=copy.reasoning;
    localizeView();
  }
  // Only classic or a failed GPU renderer needs portraits. Parsing their data
  // URLs on a normal switch into 3D would block the first animation frame.
  function requestArtwork(){
    if(activeView.hd)return;
    applyArtwork(artwork);
  }
  function applyArtwork(images) {
    const {root,sky}=activeView;
    activeView.hd=true;
    // Keep the thumbnail visible until decoding finishes. Feeding the images
    // directly to the decoder avoids parsing multi-megabyte CSS on a view switch.
    for(const icon of root.querySelectorAll('[data-celestial]')){
      const image=new Image();
      image.alt='';image.draggable=false;image.decoding='async';
      image.src=images[icon.dataset.celestial.toLowerCase()];
      image.decode().then(()=>{
        if(lifetime.signal.aborted)return;
        icon.style.backgroundImage='none';
        icon.prepend(image);
      },()=>{}); // The thumbnail remains if decoding fails.
    }
    if(scene)return;
    if(typeof images.starField==='string' && images.starField.startsWith('data:image/webp;base64,'))
      sky.style.borderImageSource='url("'+images.starField+'")';
    visuals.setArtwork(images);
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
    const visibleRows=rows.filter(m=>m.family===modelFamily), rowKey=JSON.stringify(visibleRows);
    // Read before invalidating the panel's inherited colors and geometry. A new
    // family starts at the top, a price or language refresh preserves position.
    const scroll=rowKey!==listSignature ? list.scrollTop : 0;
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
    if(moving)visuals.orbitChanged?.();
    if (rowKey!==listSignature) {
      listSignature=rowKey;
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
      if(scroll)list.scrollTop=moving ? 0 : scroll;
      orbit.queueLinks();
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
  function switchFamily(family,trusted) {
    if(!panel.isConnected || !families.includes(family) || family===modelFamily)return;
    const p=validProps();
    if(!p || blocked(p))return;
    const choices=models(p), target=latestInFamily(choices,family);
    // Preview immediately. Serialize native writes and retain only the last user intent.
    if(pending && pending.id!==p.model) {
      pending.nextFamily=target && target.model!==pending.id && !p.modelOptionsDisabled ? family : null;
      pending.preview=family;pending.familyTrusted=trusted;
    } else {
      if(pending){pending.nextFamily=null;pending.preview=null;}
      if(target && !p.modelOptionsDisabled && target.model!==p.model)select(p,target.model,null,trusted);
    }
    if(!panel.isConnected)return; // Codex can veto a model change and close the picker.
    modelFamily=family;draw(nativeProps(anchor) || p,choices);orbit.queueLinks();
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
        select(p,next.model,null,op.familyTrusted);
        return;
      }
    }
    // A speed callback has no model argument. Deliver local choices only once
    // this session's native props belong to the requested model.
    if (nativeEffort(p)===op.effortSent) op.effortSent=undefined;
    if (op.effort!==undefined && op.effortSent===undefined) {
      if (op.effort===nativeEffort(p) || p.reasoningEffortDisabled || !efforts(current(p)).includes(op.effort)) {
        op.effort=undefined;
      } else {
        op.effortSent=op.effort;
        if (!select(p,op.id,op.effort,op.effortTrusted)) op.effort=op.effortSent=undefined;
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
    panel.remove();detachView();signature='';modelFamily=null;openedIn=null;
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
    const session=pending || substitution || openedIn ? sessionKey(root) : null;
    checkSession(root,session);
    const node=anchor?.isConnected && root.contains(anchor) && anchor.matches(selector) ? anchor : root.querySelector(selector);
    if (node!==anchor) {
      close(); undecorate(); nativeChanges.disconnect(); anchor=node; lastModel=null;
      if (node) nativeChanges.observe(node,{childList:true,subtree:true,characterData:true,attributes:true,
        attributeFilter:['data-selected-reasoning-effort','data-model-selection-label','disabled','aria-disabled','data-state','d']});
    }
    if (!anchor) return;
    if (openedIn && openedIn!==session) close();
    const p=nativeProps(anchor);
    if (!p || !p.models.length || !p.model || p.open || blocked(p) || anchor.closest('[data-app-shell-active-page="false"]')) {
      if (p?.open || anchor.closest('[data-app-shell-active-page="false"]')) clearPending();
      close(); undecorate(); return;
    }
    reconcileEffort(p);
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
    if(!activeView)mountView(panel.dataset.view);
    if(!scene)requestArtwork();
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
  function activePickerFiber(p) {
    if (window.__galaxyModelSelector!==host || state.disposed || !host.codexMode ||
        !panel.isConnected || !anchor?.isConnected) return null;
    const page=activeRoot();
    if (!page.contains(anchor) || openedIn!==sessionKey(page)) return null;
    const fiber=nativePickerFiber(anchor);
    return fiber?.memoizedProps===p ? fiber : null;
  }
  // Only the committed composer selection hook owns this transaction. Other
  // controls can have their own stores, even in the same React component.
  function fullAccessStore(p) {
    let fiber=activePickerFiber(p);
    for (let i=0;fiber && i<120;i++,fiber=fiber.return) {
      const groups=fiber.updateQueue?.memoCache?.data;
      if (!Array.isArray(groups)) continue;
      for (const group of groups) {
        if (!Array.isArray(group) || !group.includes('full-access')) continue;
        const owner=group.find(v=>typeof v?.selectComposerModelAndReasoningEffort==='function');
        if (!owner || !group.includes(owner.selectComposerModelAndReasoningEffort)) continue;
        const settings=owner.modelSettings;
        if (!settings || settings.isLoading || settings.model!==p.model || settings.reasoningEffort!==nativeEffort(p)) return null;
        const stores=new Set(group.filter(v=>typeof v?.get==='function' && typeof v?.set==='function' && typeof v?.watch==='function'));
        if (stores.size!==1) return null;
        const [store]=stores;
        return Object.getOwnPropertyDescriptor(store,'set')?.writable ? store : null;
      }
    }
    return null;
  }
  function ultraConfirmation(before,after) {
    if (!Array.isArray(before?.modals) || before.modals.length || before.localModals?.size ||
        !Array.isArray(after?.modals) || after.modals.length!==1 || after.localModals!==before.localModals ||
        !Number.isSafeInteger(before.nextKey) || after.nextKey!==before.nextKey+1) return null;
    const entry=after.modals[0], props=entry?.props;
    if (entry?.key!==before.nextKey || entry.blocksOtherModals!==true || entry.onDispose ||
        typeof entry.ModalComponent!=='function' || typeof props?.canContinue!=='boolean' ||
        typeof props.onContinueWithFullAccess!=='function' || typeof props.onContinueWithFallback!=='function' ||
        typeof props.onClose!=='function') return null;
    // Identify the official action, independent of localized text. An unknown
    // dialog must be published untouched and retain normal focus and Escape.
    const component=Function.prototype.toString.call(entry.ModalComponent);
    return component.includes('composer.mode.agentMode.ultraFullAccessConfirm.continueWithFullAccess') &&
      component.includes('composer.mode.agentMode.ultraFullAccessConfirm.continueWithRestrictedPermissions') ? props : null;
  }
  function selectUltra(store,p,id) {
    // Codex checks model restrictions first and synchronously queues this one
    // dialog. Return the unchanged state before any UI subscriber sees it.
    const set=store.set;
    let action=null;
    function selectSet(key,update) {
      if (this!==store || store.set!==selectSet || arguments.length!==2 || action || typeof update!=='function' ||
          !Function.prototype.toString.call(update).includes('ModalComponent')) return set.apply(this,arguments);
      return set.call(this,key,function(before) {
        const after=update.apply(this,arguments);
        if (store.set!==selectSet || action) return after;
        const request=ultraConfirmation(before,after);
        if (!request || !activePickerFiber(p)) return after;
        action=request;
        return before;
      });
    }
    try {
      store.set=selectSet;
      p.onSelectModel(id,'ultra');
    } finally {
      if (store.set===selectSet) store.set=set;
    }
    // Use the same two callbacks as “Use Full access”. Never set a permission
    // mode, click a DOM button, or leave a handler waiting for a later dialog.
    if (action) {
      action.onContinueWithFullAccess();
      action.onClose();
    }
  }
  function select(p,id,requestedEffort,trusted) {
    if ((pending && pending.id!==p.model) || blocked(p)) return;
    const option=models(p).find(o=>o.model.model===id);
    if (!option || option.disabledReason!=null) return;
    const changed=id!==p.model, levels=efforts(option.model);
    if (requestedEffort==null ? p.modelOptionsDisabled : p.reasoningEffortDisabled) return;
    if (!changed && requestedEffort==null) return;
    const preferred=requestedEffort ?? pending?.effort ?? substitution?.preferred ?? nativeEffort(p);
    const effort=requestedEffort ?? compatibleEffort(option.model,preferred);
    if ((effort!=null && levels.length && !levels.includes(effort)) || (!changed && nativeEffort(p)===effort)) return;
    if (p.onBeforeSelectModel?.(id)===false) { close();return; }
    if (changed) {
      const op=beginSelection(p,id);
      op.preferred=preferred;
      if (effort && effort!==preferred && effortOrder.includes(preferred) && levels.includes(effort)) {
        op.substitution={id,preferred,applied:effort,page:op.page,session:op.session};
      }
    }
    try {
      const store=trusted && effort==='ultra' && nativeEffort(p)!=='ultra' &&
        levels.includes(effort) && !p.reasoningEffortDisabled && fullAccessStore(p);
      if (store) selectUltra(store,p,id);
      else p.onSelectModel(id,effort);
      if (changed) p.onSelectModelOption?.();
    } catch (err) { clearPending();throw err; }
    schedule();return true;
  }
  function chooseControl(p,kind,value,trusted) {
    if (!p || blocked(p)) return;
    const choices=models(p), model=displayModel(p,choices);
    let op=controlOperation(p,model);
    if (drawnModel!==model.model || pending?.nextFamily || (pending && pending.id!==p.model && !op)) return;
    if (kind==='effort') {
      if (p.reasoningEffortDisabled || !efforts(model).includes(value)) return;
      substitution=null;
      if (!op) {select(p,p.model,value,trusted);return;}
      op.substitution=null;
      op.preferred=value;
      op.effort=value;op.effortTrusted=trusted;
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
  function checkSession(root,session) {
    if (pending && (pending.page!==root || pending.session!==session)) clearPending();
    if (substitution && (substitution.page!==root || substitution.session!==session)) substitution=null;
  }
  function validProps() {
    const root=activeRoot(),session=sessionKey(root);
    checkSession(root,session);
    if (!anchor?.isConnected || !root.contains(anchor) || openedIn!==session) {close();clearPending();return null;}
    const p=nativeProps(anchor);
    if (!p || p.open || p.disabled) {close();return null;}
    reconcileEffort(p);
    return p;
  }
  listen(panel,'keydown',()=>panel.removeAttribute('data-pointer-open'));
  listen(panel,'click',e=>{
    const b=e.target.closest('button'); if (!b) {
      if(!e.target.closest('.galaxy-ms-tools,.galaxy-ms-controls,.galaxy-ms-models,.galaxy-ms-inspector,.galaxy-ms-viewport'))close(true);
      return;
    }
    if(b.disabled)return;
    if (b.matches('.galaxy-ms-close')) { close(true);return; }
    if (b.dataset.viewMode) {switchView(b.dataset.viewMode);return;}
    if (b.dataset.family) {switchFamily(b.dataset.family,e.isTrusted);return;}
    const p=validProps(); if(!p)return;
    if (b.dataset.modelId) {
      select(p,b.dataset.modelId,null,e.isTrusted);
      if (panel.isConnected) {
        const next=nativeProps(anchor) || p;
        draw(next,models(next));
      }
    }
    else if (b.hasAttribute('data-tier')) chooseControl(p,'tier',b.dataset.tier);
    else if (b.dataset.effort) chooseControl(p,'effort',b.dataset.effort,e.isTrusted);
  });
  listen(range,'change',e=>chooseControl(validProps(),'effort',currentEfforts[range.value],e.isTrusted));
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
  listen(window,'resize',()=>orbit?.place());
  listen(window,'languagechange',schedule);
  listen(document,'scroll',e=>{if(panel.isConnected && !panel.contains(e.target))orbit.place();},true);
  const mutations=new MutationObserver(records=>{
    if (!anchor?.isConnected) {
      // Only mounting/replacement can supply a missing trigger. Ignore transcript churn.
      if (anchor || records.some(r=>r.type==='attributes' || (!r.target.closest?.('[data-turn-key]') &&
          [...r.addedNodes].some(n=>n.nodeType===1 && (n.matches(selector)||n.querySelector(selector)))))) schedule();
    } else if (records.some(r=>r.type==='attributes' && (['data-app-shell-active-page','data-rail-home-surface','data-chatgpt-composer'].includes(r.attributeName) || pending || panel.isConnected))) schedule();
  });
  function checkView(context,mode) {
    const buttons=[...viewButtons.children];
    if(panel.dataset.view!==mode || buttons.length!==2 || buttons.some((b,i)=>{
      const expected=i===0 ? '2D' : '3D';
      const r=b.getBoundingClientRect();
      return b.dataset.viewMode!==expected || !context.visible(b) || b.disabled ||
        b.getAttribute('aria-pressed')!==String(mode===expected) ||
        document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('button')!==b;
    }))throw Error('2D / 3D 视图切换按钮异常');
    const lead=nav.querySelector('[data-slot="0"][aria-pressed="true"]');
    if(!lead || !context.visible(lead) || lead.dataset.family!==modelFamily)throw Error('当前系列未挂载');
    if(mode==='3D')scene.check(context);
    else if(!panel.querySelector('.galaxy-ms-orbits path'))throw Error('星轨未挂载');
    return lead;
  }
  const state = {
    get style(){return panel.dataset.view;}, disposed:false, get anchor(){return anchor;}, get isOpen(){return panel.isConnected;},
    setMetadata(next){
      windows=next.windows;prices=indexPrices(next.prices);priceLabels=new WeakMap();
      schedule();
    },
    check(context) {
      if (containsModal(document)) return {status:'skipped',summary:'等待当前确认框关闭',details:[]};
      refresh();
      if(!anchor) return {status:'skipped',summary:'当前页面没有 Codex 模型入口',details:[]};
      if(!nativeProps(anchor) || !anchor.dataset.galaxyMsLabel) throw Error('无法读取原生模型选择器');
      const alreadyOpen=panel.isConnected, focus=document.activeElement;
      try {
        if(!open()) throw Error('模型选择器无法展开');
        const p=nativeProps(anchor), cells=list.querySelectorAll('[data-model-id]'), choices=models(p);
        const hasOther=choices.some(o=>familyOfModel(o.model)===otherFamily);
        if(context.visible(nav.lastElementChild)!==hasOther)throw Error('其他系列与可见模型目录不一致');
        if(!context.visible(panel) || nav.children.length!==families.length || !cells.length ||
           ![...cells].every(b=>choices.some(o=>o.model.model===b.dataset.modelId) && b.querySelector('.galaxy-ms-price')?.textContent)) throw Error('模型或定价行未正确挂载');
        const lead=checkView(context,this.style);
        // Switching a family now commits the model. Inspect its target without writing user preferences.
        const target=latestInFamily(choices,lead.dataset.family);
        if(target && ![...cells].some(b=>b.dataset.modelId===target.model))throw Error('系列默认型号未显示在星轨中');
        if(!speedRow.hidden){
          const speedButtons=[...segments.children];
          for(const button of speedButtons){
            if(!pending && !p.serviceTierOptionsLoading &&
               (button.getAttribute('aria-pressed')==='true')!==(tierID(button.dataset.tier || null)===tierID(p.selectedServiceTier)))
              throw Error('速度选中态与 Codex 当前档位不一致');
            if(button.disabled)continue;
            const rect=button.getBoundingClientRect();
            for(const x of [rect.left+2,rect.left+rect.width/2,rect.right-2]){
              for(const y of [rect.top+2,rect.top+rect.height/2,rect.bottom-2]){
                if(document.elementFromPoint(x,y)?.closest('button')!==button)throw Error('速度档位被其他控件遮挡');
              }
            }
          }
        }
        const bolt=tierBolt(p.selectedServiceTier);
        if (bolt ? speedIcon.parentNode!==anchor || !context.visible(speedIcon) || speedPath.getAttribute('d')!==bolt.path
                 : speedIcon.isConnected) throw Error('聊天框速度图标与当前档位不一致');
        const effort=effortName(modelEffort(p,current(p)));
        if (effort ? effortLabel.parentNode!==anchor || !context.visible(effortLabel) || effortLabel.textContent!==effort
                   : effortLabel.isConnected) throw Error('聊天框推理强度与当前档位不一致');
        if(efforts(displayModel(p,choices)).length!==ticks.children.length) throw Error('推理档位与原生目录不一致');
        const selected=nativeEffort(p);
        if(!pending && efforts(current(p)).includes(selected) &&
           (currentEfforts[range.value]!==selected || ticks.querySelector('[aria-pressed=true]')?.dataset.effort!==selected))
          throw Error('推理强度滑块或选中项与 Codex 不一致');
        // Never move a user's open panel or save a test view. The switch and
        // restoration are synchronous, before any GPU frame can be submitted.
        if(!alreadyOpen && !pending){
          const before=this.style, other=before==='2D'?'3D':'2D';
          const model=p.model, tier=p.selectedServiceTier, level=nativeEffort(p);
          try {
            switchView(other,false);
            checkView(context,other);
            const current=nativeProps(anchor);
            if(!list.contains(cells[0]) || current?.model!==model || current.selectedServiceTier!==tier || nativeEffort(current)!==level)
              throw Error('切换视图改变了模型或档位');
          } finally {switchView(before,false);}
          checkView(context,before);
        }
        if(!alreadyOpen){
          const escape=new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true});
          panel.dispatchEvent(escape);
          if(panel.isConnected || !escape.defaultPrevented || document.activeElement!==anchor)throw Error('Esc 未能关闭星轨并恢复焦点');
        }
        return {status:'passed',summary:this.style+' 星系、视图切换按钮、型号与档位正常',details:alreadyOpen?[]:['Esc 可关闭星轨并恢复焦点']};
      } finally { if(!alreadyOpen){close();if(focus?.isConnected)focus.focus({preventScroll:true});} }
    },
    dispose(){
      this.disposed=true;clearPending();cancelAnimationFrame(frame);lifetime.abort();mutations.disconnect();
      languageChanges.disconnect();nativeChanges.disconnect();close();
      for(const view of views.values())view.visuals.dispose();
      views.clear();
      undecorate();style.remove();viewStyle.remove();anchor=null;
    }
  };
  mutations.observe(document.documentElement,{childList:true,subtree:true,attributes:true,
    attributeFilter:['data-app-shell-active-page','data-rail-home-surface','data-chatgpt-composer','data-above-composer-conversation-id','data-request-user-input-auto-resolution-conversation-id','data-response-annotation-conversation']});
  languageChanges.observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  refresh();
  return state;
}
