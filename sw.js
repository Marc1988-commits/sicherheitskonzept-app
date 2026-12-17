// Service Worker: hält die App auf dem Gerät vor, damit sie installiert und ohne Internet startet.
// Konzeptdaten (Firestore) laufen nicht hierüber, die speichert die App selbst (IndexedDB).
const VERSION='b940274124', CACHE='sk-app-'+VERSION;
const FILES=['./','index.html','manifest.json','favicon.png','apple-touch-icon.png','icon-192.png','icon-512.png','logo.png','logo_gross.png','pdf_kopf.png','pdf_fuss.png',
  'lib/pdfmake.min.js','lib/vfs_fonts.js','lib/pdf-lib.min.js'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('sk-app-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{ const r=e.request, u=new URL(r.url);
  if(r.method!=='GET'||u.origin!==location.origin) return;
  if(r.mode==='navigate'||u.pathname.endsWith('/')||u.pathname.endsWith('index.html')){ // Seite: erst Netz (neueste Fassung), sonst gespeicherte
    e.respondWith(fetch(r).then(res=>{ if(res.ok){ const c=res.clone(); caches.open(CACHE).then(ca=>ca.put('index.html',c)); } return res; })
      .catch(()=>caches.match('index.html',{ignoreSearch:true}))); return; }
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(hit=>hit||fetch(r).then(res=>{ if(res.ok){ const c=res.clone(); caches.open(CACHE).then(ca=>ca.put(r,c)); } return res; }))); });
