// Galaxy Model Selector launcher. Connects to the desktop client started by this process.
import { readFile, stat } from 'node:fs/promises';
import { join, isAbsolute } from 'node:path';
import { homedir } from 'node:os';
import { createServer } from 'node:net';
import { spawn, execFileSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { makePageScript, isChatPage, selectorType, VERSION } from './selector.mjs';

const local = '127.0.0.1';
const [nodeMajor, nodeMinor] = process.versions.node.split('.').map(Number);
const hasStableWebSocket = (nodeMajor > 22 || (nodeMajor === 22 && nodeMinor >= 4)) &&
  typeof globalThis.WebSocket === 'function';
const name = 'Galaxy Model Selector';
const isFile = async p => Boolean(p && await stat(p).then(s=>s.isFile(),()=>false));
const short = e => e?.message || String(e);

const usage = 'Usage: node launch.mjs [2d|3d]  or  node launch.mjs --type 2d|3d\n' +
  'Switch views inside the picker. Without an override it remembers your last choice (initially 2d).';

function launchType(args) {
  if (!args.length) return null;
  if (args.length===1) return selectorType(args[0].replace(/^--type=/,''));
  if (args.length===2 && args[0]==='--type') return selectorType(args[1]);
  throw Error(usage);
}

async function settings(type) {
  let prices;
  try {
    prices = JSON.parse((await readFile(new URL('./prices.json',import.meta.url),'utf8')).replace(/^\uFEFF/,''));
    if (!Array.isArray(prices)) throw Error('The top-level value must be an array');
    const seen = new Set();
    for (const [i,row] of prices.entries()) {
      const id = row?.modelName?.trim?.().toLowerCase();
      if (!id || seen.has(id)) throw Error('Entry '+(i+1)+' has a missing or duplicate modelName');
      row.modelName = id; seen.add(id);
      for (const key of ['inputPerMillion','cachedInputPerMillion','outputPerMillion'])
        if (!Number.isFinite(row[key]) || row[key]<0) throw Error(id+': '+key+' must be a non-negative number');
    }
  } catch (err) { throw Error('Could not read prices.json: '+short(err)); }
  const windows = Object.create(null);
  try {
    const cache = JSON.parse(await readFile(join(process.env.CODEX_HOME || join(homedir(),'.codex'),'models_cache.json'),'utf8'));
    for (const m of cache.models || []) if (typeof m.slug==='string' && Number.isSafeInteger(m.context_window) && m.context_window>0)
      windows[m.slug.trim().toLowerCase()]=m.context_window;
  } catch { /* No catalog yet. The live model may still provide its window. */ }
  // The launcher disconnects after installation. Keep both sets of compressed
  // maps local to the page and let each renderer decode only visible bodies.
  const maps = await Promise.all(['terra','luna'].flatMap(key => ['map','material'].map(async kind => {
    const data = await readFile(new URL('./surfaces/'+key+'-'+kind+'.webp',import.meta.url));
    return [key+(kind==='map'?'Map':'-material'),'data:image/webp;base64,'+data.toString('base64')];
  })));
  return makePageScript(prices,windows,Object.fromEntries(maps),type);
}

const runText = (exe,args) => execFileSync(exe,args,{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','ignore'],timeout:12000}).trim();
async function findApp() {
  const explicit=process.env.CODEX_APP_PATH;
  if (explicit && !isAbsolute(explicit)) throw Error('CODEX_APP_PATH must be an absolute path');
  if (process.platform === 'darwin') {
    const bundles=explicit?[explicit]:['/Applications',join(homedir(),'Applications')].flatMap(d=>['Codex.app','ChatGPT.app'].map(n=>join(d,n)));
    for(const bundle of bundles) {
      const plist=join(bundle,'Contents/Info.plist');
      if(!await isFile(plist)) continue;
      const read=k=>runText('/usr/libexec/PlistBuddy',['-c','Print :'+k,plist]);
      if(read('CFBundleIdentifier')!=='com.openai.codex')continue;
      const exe=join(bundle,'Contents/MacOS',read('CFBundleExecutable'));
      if(await isFile(exe))return exe;
    }
  } else if(process.platform === 'win32'){
    const candidates=explicit?[explicit]:[];
    if(!explicit){
      // Store installations can move on update. Use the current user's package manifest.
      const ps=`[Console]::OutputEncoding=[System.Text.UTF8Encoding]::new($false)
        Get-AppxPackage | Where-Object {$_.Name -match 'OpenAI.*Codex'} | ForEach-Object {
          $pkg=$_; (Get-AppxPackageManifest -Package $pkg.PackageFullName).Package.Applications.Application | ForEach-Object {
            if ($_.Executable -and $_.Executable -match '(?i)(^|[\\\\/])(Codex|ChatGPT)\\.exe$') {Join-Path $pkg.InstallLocation $_.Executable}
          }
        }`;
      try {candidates.push(...runText('powershell.exe',['-NoProfile','-NonInteractive','-Command',ps]).split(/\r?\n/).filter(Boolean));} catch {}
      for(const d of [process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA,'Programs'),process.env.ProgramFiles].filter(Boolean))
        candidates.push(join(d,'Codex','Codex.exe'));
    }
    for(const p of candidates)if(await isFile(p))return p;
  } else throw Error('The launcher supports macOS and Windows');
  throw Error('Codex desktop app not found. See the README for how to set CODEX_APP_PATH.');
}

async function freePort() {
  const server=createServer();
  await new Promise((ok,no)=>server.once('error',no).listen(0,local,ok));
  const port=server.address().port;
  await new Promise((ok,no)=>server.close(err=>err?no(err):ok()));
  return port;
}
function pageEndpoint(target,port) {
  if(target?.type!=='page' || typeof target.id!=='string' || !isChatPage(target.url))return null;
  try {
    const ws=new URL(target.webSocketDebuggerUrl);
    if(ws.origin==='ws://'+local+':'+port && !ws.username && !ws.password && !ws.search && !ws.hash &&
       /^[a-z0-9-]+$/i.test(target.id) && ws.pathname==='/devtools/page/'+target.id)return ws.href;
  } catch {}
  return null;
}

// Send a single fixed payload. Codex keeps the installed UI after this socket closes.
async function installPage(url,source) {
  let socket;
  if (hasStableWebSocket) {
    socket = new globalThis.WebSocket(url);
  } else {
    const {default: WebSocketClient} = await import('./vendor/ws/client.cjs');
    socket = new WebSocketClient(url, {perMessageDeflate:false});
  }
  let timer;
  try {
    return await new Promise((resolve,reject)=>{
      timer=setTimeout(()=>reject(Error('The page timed out while confirming installation')),12000);
      socket.onerror=()=>reject(Error('Could not connect to the page debugger'));
      socket.onclose=()=>reject(Error('The page closed before confirming installation'));
      socket.onopen=()=>socket.send(JSON.stringify({id:1,method:'Runtime.evaluate',
        params:{expression:source,awaitPromise:true,returnByValue:true}}));
      socket.onmessage=({data})=>{
        const msg=JSON.parse(data);if(msg.id!==1)return;
        const error=msg.error?.message || msg.result?.exceptionDetails?.exception?.description || msg.result?.exceptionDetails?.text;
        if(error)reject(Error(error));
        else if(msg.result?.result?.value!==true)reject(Error('The main page did not confirm selector installation'));
        else resolve();
      };
    });
  } finally {clearTimeout(timer);socket.close();}
}

async function injectOnce(port,child,source) {
  const installed=new Set();
  let connected=false, failures=0, lastError;
  for(const end=Date.now()+45000;Date.now()<end;await sleep(250)){
    if(child.failure)throw child.failure;
    if(child.exitCode!==null || child.signalCode)break;
    let pages;
    try {
      const response=await fetch('http://'+local+':'+port+'/json/list',{signal:AbortSignal.timeout(1000),redirect:'error'});
      if(!response.ok)continue;
      pages=await response.json();
      if(!Array.isArray(pages))continue;
      connected=true;
    } catch {continue;}
    const urls=pages.map(t=>pageEndpoint(t,port)).filter(Boolean);
    if(!urls.length)continue;
    let failed=false;
    for(const url of urls){
      if(installed.has(url))continue;
      try {await installPage(url,source);installed.add(url);}
      catch(err){lastError=err;failed=true;}
    }
    if(!failed)return installed.size;
    // A window can be replaced during startup. Re-read the target list before retrying.
    if(++failures>=3)break;
  }
  if(lastError)throw Error('Could not install the selector in every eligible page: '+short(lastError));
  if(connected)throw Error('No compatible Codex main page found. See the compatibility notes in the README.');
  throw Error('Could not connect to the newly launched Codex instance. Save your work, quit Codex completely, and run the launcher again.');
}

async function main(){
  if(nodeMajor<20)throw Error('Install Node.js 20.0.0 or later');
  const argsIn=process.argv.slice(2);
  if (argsIn.length===1 && ['--help','-h'].includes(argsIn[0])) {console.log(usage);return;}
  const type=launchType(argsIn);
  const source=await settings(type),exe=await findApp(),port=await freePort();
  console.log(name+' '+VERSION+(type?' ('+type+')':'')+'\nLaunching '+exe);
  const args=['--remote-debugging-address='+local,'--remote-debugging-port='+port];
  // Keep Chromium's single-instance lock in the same profile if Codex was explicitly given one.
  const profile=process.env.CODEX_ELECTRON_USER_DATA_PATH;
  if(profile && isAbsolute(profile))args.push('--user-data-dir='+profile);
  const child=spawn(exe,args,{detached:true,stdio:'ignore'});
  child.on('error',err=>{child.failure=err;});child.unref();
  if(child.pid)console.log('Started process PID '+child.pid);
  const count=await injectOnce(port,child,source);
  console.log('Installation complete ('+count+(count===1 ? ' page' : ' pages')+'). The launcher has disconnected. You can close this terminal.');
}
main().catch(e=>{console.error(name+': '+short(e));process.exitCode=1;});
