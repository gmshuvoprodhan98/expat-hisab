const CACHE="expat-hisab-v12.3";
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
// Daily morning greeting (best-effort on web): Periodic Background Sync
// wakes this worker roughly twice a day on Chrome installed PWAs; if it is
// morning (06:30-12:00 local) and today's greeting has not gone out, post
// it from the plan the page saved in Cache Storage. iOS Safari has no
// periodic sync, so there the page itself does timer/catch-up on open.
self.addEventListener("periodicsync",e=>{
  if(e.tag!=="eh-morning")return;
  e.waitUntil((async()=>{
    const now=new Date(),mins=now.getHours()*60+now.getMinutes();
    if(mins<390||mins>=720)return;
    const pad=n=>String(n).padStart(2,"0");
    const today=now.getFullYear()+"-"+pad(now.getMonth()+1)+"-"+pad(now.getDate());
    const cache=await caches.open("eh-data");
    const sentRes=await cache.match("morning-sent");
    if(sentRes&&(await sentRes.text())===today)return;
    const planRes=await cache.match("morning-plan");
    if(!planRes)return;
    const mornings=await planRes.json().catch(()=>[]);
    const entry=(mornings||[]).find(x=>x.date===today);
    if(!entry)return;
    await cache.put("morning-sent",new Response(today));
    await self.registration.showNotification(entry.title||"Expat Hisab",
      {body:entry.body,icon:"./logo.png",tag:"eh-morning-"+today});
  })());
});
self.addEventListener("notificationclick",e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if("focus" in c)return c.focus();}
    return clients.openWindow("./");
  }));
});
