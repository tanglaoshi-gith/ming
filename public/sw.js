const prefix = 'ming:' + self.registration.scope + ':'
const current = prefix + '__VERSION__'
const assets = /*ASSETS*/
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(current)
  await cache.addAll(assets.map(file=>new Request('./'+file,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) if (key.startsWith(prefix) && key!==current) await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const {request} = event
  if(request.method!=='GET'||!request.url.startsWith(self.registration.scope)) return
  event.respondWith((async()=>{
    const cache=await caches.open(current)
    const file = request.mode==='navigate' ? './index.html' : request
    // The precached files are identical for every same-origin request, including CORS module scripts.
    return (await cache.match(file,{ignoreSearch:true,ignoreVary:true})) || fetch(request)
  })())
})
self.addEventListener('message',event=>{
 if(event.data==='check') event.waitUntil(caches.open(current).then(async cache=>{
  const keys=await cache.keys()
  event.ports[0]?.postMessage(keys.length===assets.length)
 }))
})
