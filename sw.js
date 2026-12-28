const CACHE="expat-hisab-v5";
const PRECACHE=["./","./index.html","./manifest.webmanifest","./logo.png","./icon-192.png","./apple-touch-icon.png","./icon.svg"];
self.addEventListener("install",e=>{e.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await Promise.allSettled(PRECACHE.map(u=>cache.add(u)));
  await self.skipWaiting();
})());});
self.addEventListener("activate",e=>{e.waitUntil((async()=>{
  const keys=await caches.keys();
  await Promise.all(keys.filter(k=>k.startsWith("expat-hisab-")&&k!==CACHE).map(k=>caches.delete(k)));
  await self.clients.claim();
})());});
self.addEventListener("fetch",e=>{
  const req=e.request;
  if(req.method!=="GET")return;
  const url=new URL(req.url);
  if(url.origin!==location.origin)return;
  if(req.mode==="navigate"||url.pathname.endsWith("/")||url.pathname.endsWith(".html")){
    e.respondWith((async()=>{
      try{
        const fresh=await fetch(req,{cache:"no-store"});
        const cache=await caches.open(CACHE);
        cache.put("./index.html",fresh.clone());
        return fresh;
      }catch(err){
        const cache=await caches.open(CACHE);
        return (await cache.match("./index.html"))||Response.error();
      }
    })());
    return;
  }
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const fresh=await fetch(req,{cache:"no-store"});
      if(fresh.ok)cache.put(req,fresh.clone());
      return fresh;
    }catch(err){
      const hit=await cache.match(req);
      return hit||Response.error();
    }
  })());
});
