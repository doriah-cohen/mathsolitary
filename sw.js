// Garde le jeu sur l'appareil : jouable sans réseau, et mis à jour dès qu'il y en a.
const C='calculs-v1',FONT='https://fonts.googleapis.com/css2?family=Rubik:wght@500;600&display=swap';
const FILES=['./','manifest.webmanifest','icon-180.png','icon-512.png'];
async function font(c){
 const r=await fetch(FONT);if(!r.ok)return;const css=await r.clone().text();
 // seulement l'alphabet latin, le seul utilisé ; la feuille est rangée en dernier
 const m=[...css.matchAll(/\/\* latin(?:-ext)? \*\/[^}]*?url\((https:[^)]+)\)/g)].map(x=>x[1]);
 await c.addAll([...new Set(m)]);await c.put(FONT,r);
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(C);await c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})));
 try{await font(c)}catch{}
 await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('calculs-')&&k!=C)await caches.delete(k);
 await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
 const q=e.request;if(q.method!='GET')return;
 const u=new URL(q.url);
 if(q.mode=='navigate'&&u.href.startsWith(self.registration.scope)){
  const net=(async()=>{const r=await fetch(q.url,{cache:'no-cache'});if(!r.ok)throw 0;await(await caches.open(C)).put('./',r.clone());return r})();
  e.waitUntil(net.catch(()=>{}));
  // réseau absent ou lent : la copie gardée s'ouvre, la nouvelle servira la fois d'après
  e.respondWith((async()=>{
   const old=await(await caches.open(C)).match('./');if(!old)return net;
   return Promise.race([net.catch(()=>old),new Promise(r=>setTimeout(r,2500,old))]);
  })());return;
 }
 if(u.href.startsWith(self.registration.scope)||/^fonts\.(googleapis|gstatic)\.com$/.test(u.host))
  e.respondWith((async()=>{const c=await caches.open(C),h=await c.match(q.url);if(h)return h;const r=await fetch(q);if(r.ok)e.waitUntil(c.put(q.url,r.clone()));return r})());
});
