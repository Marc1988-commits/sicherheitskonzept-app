// Speicher: Firestore per REST (ohne SDK, ohne Konto), Offline-Warteschlange und Zusammenführen.
// Zugriff nur über geheime Kennungen: #k= öffnet ein Konzept, #v= das eigene Verzeichnis.
const FB = __FBCONFIG__;
const FS = 'https://firestore.googleapis.com/v1/projects/'+FB.projectId+'/databases/(default)/documents/';
const rid = n => { const a=new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a,b=>'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b%56]).join(''); };
function enc(v){ if(v===null||v===undefined) return {nullValue:null}; if(typeof v==='boolean') return {booleanValue:v};
  if(typeof v==='number') return Number.isInteger(v)?{integerValue:String(v)}:{doubleValue:v}; if(typeof v==='string') return {stringValue:v};
  if(Array.isArray(v)) return {arrayValue:{values:v.map(enc)}}; const f={}; for(const k in v) if(v[k]!==undefined) f[k]=enc(v[k]); return {mapValue:{fields:f}}; }
function dec(x){ if(!x) return null; if('stringValue' in x) return x.stringValue; if('booleanValue' in x) return x.booleanValue; if('integerValue' in x) return Number(x.integerValue);
  if('doubleValue' in x) return x.doubleValue; if('nullValue' in x) return null; if('timestampValue' in x) return x.timestampValue;
  if('arrayValue' in x) return (x.arrayValue.values||[]).map(dec); if('mapValue' in x){ const o={}, f=x.mapValue.fields||{}; for(const k in f) o[k]=dec(f[k]); return o; } return null; }
const decDoc = d => { const o={}, f=d.fields||{}; for(const k in f) o[k]=dec(f[k]); return o; };
const encFields = o => enc(o).mapValue.fields;
const fp = k => /^[A-Za-z_][A-Za-z_0-9]*$/.test(k)?k:'`'+k.replace(/[`\\]/g,m=>'\\'+m)+'`';
// ---- Offline-Betrieb: Zwischenspeicher (IndexedDB) und Warteschlange für Änderungen ohne Netz ----
class NetErr extends Error {}
async function apiRaw(method,path,body,qs){ const u=FS+path+'?key='+encodeURIComponent(FB.apiKey)+(qs||''); let r;
  try{ r=await fetch(u,{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined}); }catch(e){ throw new NetErr('Kein Netz'); }
  if(r.status===404) return null; if(r.status>=500||r.status===429) throw new NetErr('Firestore '+r.status); if(!r.ok) throw new Error('Firestore '+r.status); return r.status===204?{}:r.json(); }
const IDB=(()=>{ let p=null; const open=()=>p||(p=new Promise((ok,err)=>{ const r=indexedDB.open('sk-offline',1);
    r.onupgradeneeded=()=>{ r.result.createObjectStore('kv'); r.result.createObjectStore('q',{autoIncrement:true}); };
    r.onsuccess=()=>ok(r.result); r.onerror=()=>err(r.error); }));
  const run=(st,mode,fn)=>open().then(d=>new Promise((ok,err)=>{ const t=d.transaction(st,mode), o=t.objectStore(st); let out; const rq=fn(o,v=>{out=v;});
    if(rq) rq.onsuccess=()=>{ if(out===undefined) out=rq.result; }; t.oncomplete=()=>ok(out); t.onerror=()=>err(t.error); t.onabort=()=>err(t.error); }));
  return { get:k=>run('kv','readonly',o=>o.get(k)), put:(k,v)=>run('kv','readwrite',o=>{ o.put(v,k); }), del:k=>run('kv','readwrite',o=>{ o.delete(k); }),
    keys:()=>run('kv','readonly',o=>o.getAllKeys()),
    qAll:()=>run('q','readonly',(o,set)=>{ const a=[]; o.openCursor().onsuccess=e=>{ const c=e.target.result; if(c){ a.push([c.key,c.value]); c.continue(); } else set(a); }; }),
    qAdd:it=>run('q','readwrite',(o)=>{ if(!it.full){ o.add(it); return; } o.openCursor().onsuccess=e=>{ const c=e.target.result; if(!c){ o.add(it); return; } if(c.value.path===it.path) c.delete(); c.continue(); }; }),
    qDel:k=>run('q','readwrite',o=>{ o.delete(k); }), qCount:()=>run('q','readonly',o=>o.count()) }; })();
let OFF_OK=typeof indexedDB!=='undefined', NET=navigator.onLine!==false, lastTry=0, flushing=null, NEWVID=false;
const DOCROOT='projects/'+FB.projectId+'/databases/(default)/documents/';
const isList=p=>p.split('/').length%2===1;
function maskSegs(m){ const out=[]; let cur='', bt=false; for(let i=0;i<m.length;i++){ const c=m[i];
    if(bt){ if(c==='\\'){ cur+=m[++i]; } else if(c==='`'){ bt=false; } else cur+=c; } else if(c==='`') bt=true; else if(c==='.'){ out.push(cur); cur=''; } else cur+=c; }
  out.push(cur); return out; }
function maskApply(dst,src,segs){ // dst/src: Firestore-"fields"-Objekte
  let d=dst, s=src; for(let i=0;i<segs.length-1;i++){ const k=segs[i];
    s=s&&s[k]&&s[k].mapValue?(s[k].mapValue.fields||{}):null;
    if(!d[k]||!d[k].mapValue) d[k]={mapValue:{fields:{}}}; d[k].mapValue.fields=d[k].mapValue.fields||{}; d=d[k].mapValue.fields; }
  const k=segs[segs.length-1]; if(s&&k in s) d[k]=s[k]; else delete d[k]; }
async function listTouch(path,doc){ const s=path.split('/'), id=s.pop(), lk='L:'+s.join('/'); const l=await IDB.get(lk); if(!l) return;
  const docs=(l.documents||[]).filter(d=>d.name.split('/').pop()!==id); if(doc) docs.push(doc); l.documents=docs; await IDB.put(lk,l); }
async function applyLocal(method,path,body,qs,fromServer){
  if(method==='DELETE'){ await IDB.put('D:'+path,null); await listTouch(path,null); return; }
  const masks=[...(qs||'').matchAll(/updateMask\.fieldPaths=([^&]*)/g)].map(m=>decodeURIComponent(m[1]));
  let doc; if(masks.length){ doc=(await IDB.get('D:'+path))||{name:DOCROOT+path,fields:{}}; doc.fields=doc.fields||{}; for(const m of masks) maskApply(doc.fields,body.fields||{},maskSegs(m)); }
  else doc={name:DOCROOT+path,fields:body.fields||{}};
  await IDB.put('D:'+path,doc); if(fromServer&&!masks.length) await IDB.put('S:'+path,doc); await listTouch(path,doc); }
function merge3(b,m,r){ const J=JSON.stringify, isO=x=>x&&typeof x==='object'&&!Array.isArray(x);
  if(J(m)===J(b)) return r; if(J(r)===J(b)||J(r)===J(m)) return m;
  if(isO(b)&&isO(m)&&isO(r)){ const o={}; for(const k of new Set([...Object.keys(b),...Object.keys(m),...Object.keys(r)])){ const v=merge3(b[k],m[k],r[k]); if(v!==undefined) o[k]=v; } return o; }
  return m; }
async function sendQueued(it){
  let body=it.body; const seg=it.path.split('/');
  if(it.full && seg.length===2 && seg[0]==='konzepte'){ // Konzept: Änderungen anderer seit dem letzten Abgleich zusammenführen
    const remote=await apiRaw('GET',it.path), base=await IDB.get('S:'+it.path);
    if(remote&&base){ const R=decDoc(remote), B=decDoc(base), M=decDoc(body);
      if(R.updatedAt!==B.updatedAt && !R.del){ const x=Object.assign({},M,{data:merge3(B.data||{},M.data||{},R.data||{}),updatedAt:Date.now(),updatedBy:'abgleich',updatedName:'Offline-Abgleich'}); body={fields:encFields(x)}; } } }
  await apiRaw(it.method,it.path,body,it.qs);
  if(it.method==='DELETE') await IDB.put('D:'+it.path,null); else if(it.full){ const d={name:DOCROOT+it.path,fields:body.fields}; await IDB.put('D:'+it.path,d); await IDB.put('S:'+it.path,d); await listTouch(it.path,d); } }
function offFlush(){ if(flushing) return flushing; flushing=(async()=>{ try{ const items=await IDB.qAll();
      for(const [k,it] of items){ try{ await sendQueued(it); } catch(e){ if(e instanceof NetErr) throw e; console.error('Offline-Änderung abgelehnt',it.path,e); await IDB.put('F:'+k,it); } await IDB.qDel(k); }
      setNet(true); }
    catch(e){ if(e instanceof NetErr) setNet(false); else console.error(e); }
    finally{ flushing=null; netUI(); } })(); return flushing; }
function setNet(on){ if(NET!==on){ NET=on; netUI(); } }
async function netUI(){ const el=document.getElementById('netState'); if(!el) return; let n=0; try{ n=OFF_OK?await IDB.qCount():0; }catch(_){}
  el.hidden=NET&&!n; el.className=NET?'sync':'off';
  el.textContent=NET?(n?'Abgleich … ('+n+')':''):('Offline'+(n?' · '+n+' Änderung'+(n>1?'en':'')+' nur auf diesem Gerät':' · gespeicherter Stand'));
  el.title=NET?'Offline gemachte Änderungen werden übertragen.':'Kein Netz. Du arbeitest mit dem auf diesem Gerät gespeicherten Stand. Änderungen werden lokal gespeichert und automatisch übertragen, sobald wieder Netz da ist.'; }
window.addEventListener('online',()=>{ NET=true; lastTry=0; if(OFF_OK) offFlush(); netUI(); });
window.addEventListener('offline',()=>setNet(false));
setInterval(()=>{ if(OFF_OK&&!NET&&navigator.onLine!==false&&!flushing){ lastTry=Date.now(); offFlush(); } },20000);
async function api(method,path,body,qs){
  if(!OFF_OK) return apiRaw(method,path,body,qs);
  try{ await IDB.qCount(); }catch(_){ OFF_OK=false; return apiRaw(method,path,body,qs); }
  const tryNet=NET||(navigator.onLine!==false&&Date.now()-lastTry>20000);
  if(tryNet){ lastTry=Date.now(); let go=true;
    if(await IDB.qCount()){ await offFlush(); go=NET; }
    if(go){ try{ const r=await apiRaw(method,path,body,qs); setNet(true);
        if(method==='GET'){ if(isList(path)) await IDB.put('L:'+path,r||{documents:[]}); else { await IDB.put('D:'+path,r); if(r&&path.split('/').length===2) await IDB.put('S:'+path,r); } }
        else await applyLocal(method,path,body,qs,true);
        return r; }
      catch(e){ if(!(e instanceof NetErr)) throw e; setNet(false); } } }
  if(method==='GET'){ const c=await IDB.get((isList(path)?'L:':'D:')+path); if(c===undefined) throw new Error('Offline: auf diesem Gerät nicht gespeichert'); return c; }
  await applyLocal(method,path,body,qs,false);
  await IDB.qAdd({method,path,body,qs:(qs||'').replace(/&currentDocument\.updateTime=[^&]*/,''),full:method==='PATCH'&&!/updateMask/.test(qs||''),t:Date.now()}); netUI();
  return {}; }
async function offlineLaden(mitDateien,onstep){ // alle Konzepte des Verzeichnisses (und optional Dateien) auf dieses Gerät holen
  const V=SINGLE?null:await verzGet(); const ids=SINGLE?[SINGLE]:Object.keys(V.items); let i=0;
  if(V) for(const fid of Object.keys(V.firmen)) await api('GET','verzeichnis/'+fid);
  for(const id of ids){ onstep&&onstep('Lade Konzept '+(++i)+' von '+ids.length+' …'); await api('GET','konzepte/'+id);
    const l=await api('GET','konzepte/'+id+'/dateien',null,'&pageSize=300');
    if(mitDateien) for(const d of (l&&l.documents)||[]){ const f=decDoc(d); for(let n=0;n<(f.n||0);n++) await api('GET',d.name.slice(DOCROOT.length)+'/teile/'+n); } }
  if(!NET) throw new Error('Kein Netz'); return ids.length; }
const snapOf=(id,data)=>({id, exists:data!=null, data:()=>data, metadata:{fromCache:false}});
// Modus: #k=<id> (einzelnes Konzept, z. B. für Externe) oder #v=<id> (eigenes Verzeichnis)
function readHash(){ const h=location.hash.slice(1), m={}; h.split('&').forEach(p=>{ const i=p.indexOf('='); if(i>0) m[p.slice(0,i)]=decodeURIComponent(p.slice(i+1)); }); return m; }
let H=readHash(), VID=null, SINGLE=null;
try{ if(H.v) localStorage.setItem('sk_v',H.v); }catch(_){}
if(H.k) SINGLE=H.k; else { try{ VID=H.v||localStorage.getItem('sk_v'); }catch(_){ VID=H.v||null; } if(!VID){ VID=rid(24); NEWVID=true; } if(!H.v) history.replaceState(null,'','#v='+VID); }
let verzCache=null;
async function verzGet(){ if(!VID) return {items:{}}; const d=await api('GET','verzeichnis/'+VID); verzCache=d?decDoc(d):{items:{}}; verzCache.items=verzCache.items||{}; verzCache.firmen=verzCache.firmen||{}; return verzCache; }
// Kurzangaben je Konzept, damit die Übersicht ohne Laden aller Konzepte auskommt
function verzEintrag(v){ const d=v.data||{}, m=d.m||{}, a=d.a||{};
  return {title:v.title||'',updatedAt:v.updatedAt||Date.now(),typ:d.typ||undefined,fmt:d.v||undefined,status:m.status||undefined,beginn:a['ver.beginn']||undefined,ort:a['dok.gemeinde']||undefined,
    kunde:(m.kunde&&m.kunde.name)||undefined,ersteller:(m.ersteller&&m.ersteller.name)||undefined}; }
// Firmenprofile liegen als eigene Dokumente mit geheimer Kennung neben dem Verzeichnis, das Verzeichnis kennt nur Name und Art.
async function firmaGet(fid){ const d=await api('GET','verzeichnis/'+fid); return d?decDoc(d):null; }
async function firmaPut(fid,f){ const id=fid||'f'+rid(25); await api('PATCH','verzeichnis/'+id,{fields:encFields(f)});
  await firmaIndex(id,{name:f.name||'',ersteller:!!f.ersteller,kunde:!!f.kunde,ort:f.ort||''}); return id; }
async function firmaIndex(id,val){ const body={fields:{firmen:{mapValue:{fields:val?{[id]:enc(val)}:{}}}}};
  await api('PATCH','verzeichnis/'+VID,body,'&updateMask.fieldPaths='+encodeURIComponent('firmen.'+fp(id))); if(verzCache){ if(val) verzCache.firmen[id]=val; else delete verzCache.firmen[id]; } }
async function verzPut(id,val){ if(!VID) return; const body={fields:{items:{mapValue:{fields:val?{[id]:enc(val)}:{}}}}};
  await api('PATCH','verzeichnis/'+VID,body,'&updateMask.fieldPaths='+encodeURIComponent('items.'+fp(id))); }
const fdb = {
  doc: p => ({
    get: async()=>{ const d=await api('GET',p); const data=d?decDoc(d):null; return {...snapOf(p.split('/').pop(), data&&data.del?null:data),stand:d&&d.updateTime}; },
    // stand: nur schreiben, wenn seit dem Lesen niemand anderes gespeichert hat (sonst Fehler 400 oder 409)
    set: async (v,stand)=>{ await api('PATCH',p,{fields:encFields(v)},stand?'&currentDocument.updateTime='+encodeURIComponent(stand):'');
      const s=p.split('/'); if(s.length===2&&s[0]==='konzepte'){ await verzPut(s[1],verzEintrag(v)); } },
    delete: async()=>{ const s=p.split('/'); if(s.length===2&&s[0]==='konzepte'){ await api('PATCH',p,{fields:{del:{booleanValue:true}}},'&updateMask.fieldPaths=del'); await verzPut(s[1],null); } }
  }),
  collection: p => ({ onSnapshot:(cb,err)=>{ let stop=false, t=null;
    const tick=async()=>{ if(stop) return; if(document.visibilityState==='hidden'){ t=setTimeout(tick,5000); return; }
      try{ let docs=[];
        if(p==='konzepte'){ const ids=SINGLE?[SINGLE]:Object.keys((await verzGet()).items);
          for(const id of ids){ if(id===curId||SINGLE){ const d=await api('GET','konzepte/'+id); const x=d?decDoc(d):null; if(x&&!x.del) docs.push(snapOf(id,Object.assign({},verzEintrag(x),x))); }
            else { const m=verzCache.items[id]; if(m) docs.push(snapOf(id,m)); } } }
        else { const r=await api('GET',p,null,'&pageSize=300'); docs=((r&&r.documents)||[]).map(d=>snapOf(d.name.split('/').pop(),decDoc(d))); }
        if(!stop) cb({docs,metadata:{fromCache:false}}); }
      catch(e){ if(err) err(e); }
      if(!stop) t=setTimeout(tick, p==='konzepte'?12000:30000); };
    tick(); return ()=>{ stop=true; clearTimeout(t); }; } })
};
window.addEventListener('hashchange',()=>{ const h=readHash(); if((h.k&&h.k!==SINGLE)||(h.v&&h.v!==VID)) location.reload(); });
