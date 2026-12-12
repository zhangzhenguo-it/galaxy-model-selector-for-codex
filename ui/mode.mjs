// Keep only the product-mode observer when the desktop shell is in Chat, Work
// or still loading. Local-thread routes can be shared by all three products.
export function watchCodexMode(onChange) {
  const nav='nav[role="navigation"]', control='[data-composer-navigation-target]';
  const conversation='[data-chatgpt-conversation-selection-target]';
  const workHome='[data-testid="chatgpt-work-home-page"]';
  const markers=[nav,control,conversation,workHome,'[data-rail-home-surface]',
    '[data-merged-composer-mode]','form[data-chatgpt-composer]'].join(',');
  const candidates=new Set(), pending=new Set();
  let header=null, scheduled=false, disposed=false, active=false;
  const headerChanges=new MutationObserver(schedule);
  function kind(node,source) {
    let fiber=committedFiber(node);
    for (let i=0;fiber && i<80;i++,fiber=fiber.return) {
      const p=fiber.memoizedProps;
      if (source==='product') {
        if (typeof p?.onModeSelect==='function' && ['codex','chat','work'].includes(p.mode)) return p.mode;
        if (typeof p?.codexOnly==='boolean' && ['codex','chat','work'].includes(p.productMode)) return p.productMode;
      } else if (source==='control') {
        if (p?.isLocalWorkComposer===true || p?.isWorkHome===true) return 'work';
      } else if (typeof p?.isChatConversation==='boolean') {
        if (p.isInlinePreview) return 'preview';
        if (p.isConversationLoading) pending.add(node);
        if (p.isWorkConversation || ['tpp','flora'].includes(p.conversationOrigin)) return 'work';
        return p.isChatConversation ? 'chat' : 'codex';
      }
    }
    return null;
  }
  function refresh() {
    let product=null, nextHeader=null, work=false, chatForm=false, chatRoute=false;
    let thread=null, rank=-1;
    pending.clear();
    for (const node of candidates) {
      if (!node.isConnected || !node.matches(markers)) {candidates.delete(node);continue;}
      if (node.closest('[data-app-shell-active-page="false"]')) continue;
      const side=node.closest('[data-app-shell-focus-area="right-panel"]');
      if (!side) {
        if (node.matches(nav)) {
          const first=node.firstElementChild;
          nextHeader??=first;
          let leaf=first;
          for (let i=0;i<12 && leaf?.firstElementChild;i++) leaf=leaf.firstElementChild;
          const mode=leaf && kind(leaf,'product');
          if (mode) {product=mode;nextHeader=first;}
          if (mode==='work') work=true;
        }
        if (node.getAttribute('data-rail-home-surface')==='chatgpt-thread') chatRoute=true;
        if (node.matches('form[data-chatgpt-composer]')) chatForm=true;
        if (node.matches(workHome) || node.getAttribute('data-merged-composer-mode')==='work' ||
            (node.matches(control) && kind(node,'control')==='work')) work=true;
      }
      if (!node.matches(conversation)) continue;
      const local=node.closest('[data-rail-home-surface="local-thread"],[data-rail-home-surface="client-local-thread"]');
      if (side && (!node.hasAttribute('data-rail-chat-transcript') || local)) continue;
      const type=kind(node,'conversation');
      if (local && type!=='work') continue;
      if (!type) {pending.add(node);continue;}
      const priority=side ? 0 : 1;
      if (type!=='preview' && priority>=rank) {rank=priority;thread=type;}
    }
    if (header!==nextHeader) {
      headerChanges.disconnect();
      header=nextHeader;
      if (header) headerChanges.observe(header,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-label']});
    }
    const enabled=product==='codex' && !work && (thread ? thread==='codex' : !chatForm && !chatRoute);
    if (active!==enabled) {
      active=enabled;
      onChange(active);
    }
  }
  function schedule() {
    if (disposed || scheduled) return;
    scheduled=true;
    queueMicrotask(()=>{scheduled=false;if(!disposed)refresh()});
  }
  function collect(node) {
    if (node.nodeType!==1) return false;
    let matched=false;
    if (node.matches(markers)) {candidates.add(node);matched=true;}
    if (node.childElementCount) for (const child of node.querySelectorAll(markers)) {
      candidates.add(child);matched=true;
    }
    return matched;
  }
  const observer=new MutationObserver(records=>{
    let changed=false;
    for (const record of records) {
      if (record.type==='attributes') {
        if (record.target.matches(markers)) candidates.add(record.target);
        else candidates.delete(record.target);
        changed=true;
        continue;
      }
      if (record.target.matches?.(nav)) changed=true;
      for (const node of record.addedNodes) if (collect(node)) changed=true;
      if (!changed && record.removedNodes.length) {
        for (const node of candidates) if (!node.isConnected) {changed=true;break;}
      }
      if (!changed && pending.size) {
        for (const node of pending) if (node.contains(record.target)) {changed=true;break;}
      }
    }
    if (changed) schedule();
  });
  for (const node of document.querySelectorAll(markers)) candidates.add(node);
  refresh();
  observer.observe(document.documentElement,{subtree:true,childList:true,attributes:true,
    attributeFilter:['data-app-shell-active-page','data-rail-home-surface','data-app-shell-focus-area',
      'data-rail-chat-transcript','data-merged-composer-mode','data-composer-navigation-target',
      'data-chatgpt-composer','data-chatgpt-conversation-selection-target']});
  return () => {
    disposed=true;
    observer.disconnect();headerChanges.disconnect();header=null;
    candidates.clear();pending.clear();
  };
}

export function committedFiber(node) {
  const key=Object.keys(node).find(k=>k.startsWith('__reactFiber$'));
  let fiber=key && node[key], root=fiber;
  for (let i=0;root?.return && i<180;i++) root=root.return;
  if (root?.stateNode?.current && root.stateNode.current!==root && fiber?.alternate) fiber=fiber.alternate;
  return fiber;
}
