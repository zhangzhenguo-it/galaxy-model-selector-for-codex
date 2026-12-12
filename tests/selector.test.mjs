import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createContext, Script } from 'node:vm';
import { makePageScript, VERSION } from '../selector.mjs';

const payload=type=>new Script(makePageScript([],{}, {}, type));
const classic=payload(), spatial=payload('3d');

// Simulate a window whose product switcher is still loading. No renderer or
// native model callback should be needed to accept or replace an installation.
function page() {
  const observed=new Set();
  const context=createContext({
    URL, queueMicrotask, location:{href:'app://-/index.html'},
    document:{readyState:'complete',body:{},documentElement:{},querySelectorAll(){return []}},
    MutationObserver:class {
      observe(){observed.add(this)}
      disconnect(){observed.delete(this)}
    }
  });
  context.window=context.top=context;
  return {context,observed};
}

test('unrecognized destinations and embedded frames never install a picker',async()=>{
  const {context,observed}=page();
  for (const href of ['https://example.com/index.html','app://-/other.html','app://-/index.html?unknown=1']) {
    context.location.href=href;
    assert.equal(await classic.runInContext(context),false);
  }
  context.location.href='app://-/index.html';
  context.top={};
  assert.equal(await spatial.runInContext(context),false);
  assert.equal(context.__galaxyModelSelector,undefined);
  assert.equal(observed.size,0);
});

test('reinjection keeps a single picker and does not reset its view',async()=>{
  const {context,observed}=page();
  assert.equal(await classic.runInContext(context),true);
  const first=context.__galaxyModelSelector;
  assert.equal(first.version,VERSION);
  assert.equal(first.style,'2D');
  assert.equal(first.codexMode,false);
  assert.equal(first.check().status,'skipped');
  assert.equal(first.anchor,null);
  const initial=observed.size;
  assert.ok(initial>0);
  assert.equal(await spatial.runInContext(context),true);
  assert.equal(context.__galaxyModelSelector,first);
  assert.equal(first.style,'2D');
  assert.equal(observed.size,initial);
  first.dispose();
  assert.equal(observed.size,0);
  assert.equal(context.__galaxyModelSelector,undefined);

  // A legacy command line argument can still seed a new installation.
  await spatial.runInContext(context);
  const second=context.__galaxyModelSelector;
  assert.equal(second.style,'3D');
  assert.equal(second.isOpen,false);
  assert.equal(observed.size,initial);
  await classic.runInContext(context);
  assert.equal(context.__galaxyModelSelector,second);
  assert.equal(second.style,'3D');
  second.dispose();
  assert.equal(observed.size,0);
});
