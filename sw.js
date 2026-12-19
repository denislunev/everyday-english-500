// Refresh the interface while keeping downloaded lesson audio. Revision 7.
const version='everyday500-v5:'+self.registration.scope,base=['./','index.html','install.js','icon-192.png','icon-180.png','icon-512.png','maskable-512.png','style.css','app.js','icons.js','bay.svg','logo.svg','data.json','clips.json','manifest.webmanifest']
self.addEventListener('install',e=>e.waitUntil(caches.open(version).then(c=>c.addAll(base.map(path=>new Request(path,{cache:"reload"})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(a=>Promise.all(a.filter(k=>k.startsWith('everyday500-v')&&k.endsWith(':'+self.registration.scope)&&k!==version).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 let u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=='GET'||(!base.some(x=>u.href===new URL(x,self.registration.scope).href)&&!u.pathname.match(/\/audio-\d+\.bin$/)))return
 e.respondWith(caches.open(version).then(async c=>{
  let x=await c.match(e.request)
  if(x)return x
  let r=await fetch(e.request)
  if(r.ok&&!r.redirected)await c.put(e.request,r.clone())
  return r
 }))
})
