// No HTML/API cache: latest deployed offers and UI are always fetched normally.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let data={};try{data=event.data?.json()||{}}catch{}
 const safe=typeof data.url==='string'&&data.url.startsWith('/?q=')?data.url:'/';
 event.waitUntil(self.registration.showNotification(data.title||'MG VARIEDADES',{body:data.body||'Confira seus alertas de preços.',icon:'/mg-icon-192.png',badge:'/mg-favicon.png',tag:data.tag||'mg-alert',data:{url:safe}}));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 const path=event.notification.data?.url||'/';
 const url=new URL(path,self.location.origin);
 if(url.origin!==self.location.origin)return;
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(async pages=>{
   const page=pages.find(p=>new URL(p.url).origin===url.origin);
   if(page){await page.navigate(url.href);return page.focus()}
   return self.clients.openWindow(url.href);
 }));
});
