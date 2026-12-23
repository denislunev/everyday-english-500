const scope=self.registration.scope, shell='everyday500-v15:'+scope, audio='everyday500-audio:'+scope
const base=['./','index.html','install.js','icon-192.png','icon-180.png','icon-512.png','maskable-512.png','style.css','app.js','icons.js','bay.svg','logo.svg','data.json','clips.json','us-data.json','us-clips.json','manifest.webmanifest']
const urls=new Set(base.map(x=>new URL(x,scope).href))
const sound=url=>url.startsWith(scope)&&/^(?:audio|us27)-(?:[0-9]|[12][0-9])\.bin$/.test(url.slice(scope.length))
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(shell)
 await c.addAll(base.map(path=>new Request(new URL(path,scope),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 const a=await caches.open(audio)
 for(const key of await caches.keys()){
  if(!key.startsWith('everyday500-v')||!key.endsWith(':'+scope)||key===shell)continue
  try{
   const old=await caches.open(key)
   for(const request of await old.keys()){
    if(!sound(request.url)||await a.match(request))continue
    const res=await old.match(request)
    if(res?.ok&&!res.redirected)await a.put(request,res)
   }
   await caches.delete(key)
  }catch{ /* Retain the previous cache if storage is full. */ }
 }
 for(const request of await a.keys())if(!sound(request.url))await a.delete(request)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||req.headers.has('Range'))return
 const isAudio=sound(req.url)
 const address=req.mode==='navigate'&&new URL(req.url).pathname===new URL(scope).pathname?scope:req.url
 if(!isAudio&&!urls.has(address))return
 e.respondWith((async()=>{
  const cache=await caches.open(isAudio?audio:shell)
  const cached=await cache.match(address)
  if(cached)return cached
  const r=await fetch(req)
  if(r.status===200&&!r.redirected)try{await cache.put(address,r.clone())}catch{}
  return r
 })())
})
