// Network-only app: retain account photo caches. No Push or notification prompts.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 const names=await caches.keys();await Promise.all(names.filter(n=>n.startsWith('workbox-precache')).map(n=>caches.delete(n)));await self.clients.claim();
})()));
