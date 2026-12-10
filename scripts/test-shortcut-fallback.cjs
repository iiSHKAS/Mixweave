// Runs the real store and registration hook with desktop IPC isolated.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const ts = require('typescript');
const {create} = require('zustand');
const root = path.join(__dirname, '..');
const flush = () => new Promise(resolve => setImmediate(resolve));
function load(file, mocks, globals = {}) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const code = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const exports = {};
  vm.runInNewContext(code, {exports, require: name => {assert.ok(name in mocks, name);return mocks[name];}, ...globals});
  return exports;
}
async function scenario(backend, rejectRegistration = false, simulated = false) {
  const storage = new Map(), calls = [], listeners = new Map(), effects = [], actions = [];
  if (simulated) storage.set('mixweave-shortcut-fallback', JSON.stringify({seen:true,enabled:true}));
  const savedBefore = storage.get('mixweave-shortcut-fallback');
  let rejectPermission = false, rejectInput = false;
  const invoke = async (name, args) => {
    calls.push([name,args]);
    if (name === 'detect_shortcut_backend') return backend;
    if (name === 'shortcut_failure_simulated') return simulated;
    if (name === 'enable_input_shortcut_access' && rejectPermission) throw Error('cancelled');
    if (name === 'sync_input_shortcuts' && args.enabled && rejectInput) throw Error('no keyboard');
    if (name === 'sync_gnome_shortcuts' && args.enabled && rejectRegistration) throw Error('registration failed');
  };
  const locals = {getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)};
  const storeMocks = {zustand:{create},'@tauri-apps/api/core':{invoke}};
  const fallback = load('src/store/shortcutFallback.ts',storeMocks,{localStorage:locals}).useShortcutFallback;
  const settings = {enabled:true,bindings:{toggle_game:'Ctrl+Alt+G'}};
  const shortcuts = Object.assign(select=>select(settings),{getState:()=>settings});
  const selectFallback = Object.assign(select=>select(fallback.getState()),{getState:fallback.getState,setState:fallback.setState});
  const mixer = {channels:[{name:'sink_game',label:'Game',volume_percent:50,muted:false}],buses:[],micConfigs:[],overlayEnabled:false,toggleMute:(...args)=>actions.push(args)};
  const mocks = {
    react:{useEffect:fn=>effects.push(fn)},
    '@tauri-apps/api/core':{invoke},
    '@tauri-apps/api/event':{emit:async()=>{},listen:async(name,fn)=>{listeners.set(name,fn);return()=>listeners.delete(name);}},
    '@tauri-apps/plugin-global-shortcut':{register:async key=>{calls.push(['register',key]);if(rejectRegistration)throw Error('taken');},unregister:async keys=>calls.push(['unregister',keys])},
    '../store/shortcutFallback':{useShortcutFallback:selectFallback},
    '../store/shortcuts':{DEFAULT_SHORTCUTS:{toggle_game:''},useShortcutSettings:shortcuts},
    '../store/mixer':{useMixerStore:{getState:()=>mixer,setState:()=>{}}},
    '../store/channelShortcuts':{useChannelShortcuts:select=>select({byChannel:{}}),allChannelShortcutEntries:()=>[],parseChannelShortcutActionId:()=>null},
    '../store/shortcutOsd':{},'../types':{MASTER_BUS:'master',MAX_MIC_GAIN:200,MAX_VOLUME:150},
    '../store/volumeRange':{getVolumeCeiling:()=>100},'../store/theme':{currentLook:()=> 'dark'},
    '../store/osdStyle':{readOsdStyle:()=> 'fader'},'../store/osdPosition':{readOsdPosition:()=> 'right-center'},
    '../i18nCore':{translate:(_,key)=>key},
  };
  const hook = load('src/hooks/useGlobalShortcuts.ts',mocks,{document:{documentElement:{lang:'en'}}});
  hook.useGlobalShortcuts();
  const cleanups = effects.map(fn=>fn()).filter(Boolean);
  await flush();
  let cleanup = cleanups.pop();
  const rerender = async () => {
    cleanup();
    effects.length=0; hook.useGlobalShortcuts(); cleanup=effects.at(-1)(); await flush();
  };
  if (simulated) {
    await rerender();
    assert.equal(fallback.getState().enabled,false,'simulation ignores existing opt-in for this session');
    assert.equal(calls.some(([n,p])=>n==='register' || n==='sync_gnome_shortcuts' && p.enabled),false,'simulation does not register normal shortcuts');
  }
  if (!simulated && (backend === 'gnome_wayland' && !rejectRegistration || backend === 'x11' && !rejectRegistration)) {
    assert.equal(fallback.getState().seen,false,'healthy backend must not show fallback');
    if (backend === 'gnome_wayland') {
      assert.equal(calls.filter(([n,p])=>n==='sync_gnome_shortcuts' && p.enabled).length,1);
      assert.equal(calls.some(([n,p])=>n==='sync_gnome_shortcuts' && !p.enabled),false,'normal startup must not clear GNOME bindings before rebuilding them');
    }
    cleanup(); cleanups.forEach(fn=>fn()); await flush(); return;
  }
  assert.equal(fallback.getState().open,true,'failure opens prompt');
  assert.equal(calls.some(([n])=>n==='enable_input_shortcut_access'),false,'never authorize automatically');
  fallback.getState().dismiss(); await rerender();
  assert.equal(fallback.getState().open,false,'dismissal survives retries');
  const reloaded = load('src/store/shortcutFallback.ts',storeMocks,{localStorage:locals}).useShortcutFallback;
  reloaded.getState().failed('again'); assert.equal(reloaded.getState().open,false,'dismissal survives restart');
  fallback.getState().show(); rejectPermission=true;
  await fallback.getState().enable();
  assert.equal(fallback.getState().enabled,false); assert.match(fallback.getState().error,/cancelled/);
  rejectPermission=false; await fallback.getState().enable(); await rerender();
  assert.equal(fallback.getState().active,true,'alternative starts after authorization');
  const enabledCall = calls.findLast(([n,p])=>n==='sync_input_shortcuts' && p.enabled);
  assert.equal(enabledCall[1].bindings.toggle_game,'Ctrl+Alt+G');
  listeners.get('mixweave://input-shortcut')({payload:'toggle_game'});
  assert.equal(actions.length,1,'evdev action reaches existing audio dispatch');
  listeners.get('mixweave://shortcut')({payload:'toggle_game'});
  assert.equal(actions.length,1,'old GNOME path is gated');
  listeners.get('input-shortcuts-available')({payload:false}); assert.equal(fallback.getState().active,false);
  listeners.get('input-shortcuts-available')({payload:true}); assert.equal(fallback.getState().active,true);
  settings.enabled=false; await rerender();
  assert.equal(fallback.getState().active,false);
  listeners.get('mixweave://input-shortcut')({payload:'toggle_game'}); assert.equal(actions.length,1);
  settings.enabled=true; rejectInput=true; await rerender();
  assert.equal(fallback.getState().active,false); assert.match(fallback.getState().error,/no keyboard/);
  rejectInput=false; await fallback.getState().enable(); await rerender(); assert.equal(fallback.getState().active,true);
  fallback.getState().disable(); await rerender();
  assert.equal(fallback.getState().active,false);
  listeners.get('mixweave://input-shortcut')({payload:'toggle_game'}); assert.equal(actions.length,1);
  cleanup(); cleanups.forEach(fn=>fn()); await flush();
  if (simulated) assert.equal(storage.get('mixweave-shortcut-fallback'),savedBefore,'simulation must preserve real consent');
}
(async()=>{
  for(const [backend,reject] of [['unsupported',false],['gnome_wayland',false],['gnome_wayland',true],['x11',false],['x11',true]]) {
    await scenario(backend,reject); console.log('PASS',backend,reject?'registration failure':'');
  }
  await scenario('gnome_wayland',false,true); console.log('PASS simulated GNOME failure, real fallback dispatch and unchanged saved consent');
  await scenario('x11',false,true); console.log('PASS simulated X11 failure');
})().catch(error=>{console.error(error);process.exitCode=1;});
