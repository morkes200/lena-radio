/* راديو لينا فاشون - service worker
   بيخلّى البرنامج يفتح من غير نت، والملفات الأساسية محفوظة على الجهاز. */
var CACHE = 'lena-radio-v13';
var SHELL = [
  './',
  'index.html',
  'manifest.webmanifest',
  'ident_welcome.mp3',
  'ident_christmas.mp3',
  'icon-192.png',
  'icon-512.png',
  'icon-maskable-512.png',
  'apple-touch-icon.png'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){
      return Promise.all(SHELL.map(function(u){
        return c.add(new Request(u, { cache: 'reload' })).catch(function(){});
      }));
    }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET') return;
  var url;
  try{ url = new URL(req.url); }catch(err){ return; }
  if(url.origin !== self.location.origin) return;   /* السحابة وأى خدمة برة السيرفر بنسيبها تعدى */

  var isDoc = req.mode === 'navigate' || url.pathname.slice(-1) === '/' || /\/index\.html$/.test(url.pathname);

  if(isDoc){
    /* الصفحة: نحاول النت الأول عشان التحديثات توصل، ولو مفيش نت نفتح المحفوظ */
    e.respondWith(
      fetch(req).then(function(r){
        var cp = r.clone();
        caches.open(CACHE).then(function(c){ c.put(req, cp); });
        return r;
      }).catch(function(){
        return caches.match(req).then(function(r){
          return r || caches.match('index.html') || caches.match('./');
        });
      })
    );
    return;
  }

  /* باقى الملفات: المحفوظ الأول */
  e.respondWith(
    caches.match(req).then(function(hit){
      if(hit) return hit;
      return fetch(req).then(function(r){
        if(r && r.ok){
          var cp = r.clone();
          caches.open(CACHE).then(function(c){ c.put(req, cp); });
        }
        return r;
      });
    })
  );
});
