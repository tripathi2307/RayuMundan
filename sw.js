// v44: network first for the page itself so a new version shows immediately; music files are never intercepted.
var CACHE = "invite-v44";
var FILES = ["./", "./index.html", "./icon-192.png", "./icon-512.png", "./manifest.webmanifest"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(FILES.map(function (f) { return fetch(f, { cache: "reload" }).then(function (r) { if (r && r.ok) return c.put(f, r); }).catch(function () {}); }));
  }));
  self.skipWaiting();
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    // a phone that already had an older version of this invitation reloads once so it picks up this one; a first-time visitor is left alone
    var hadOld = keys.some(function (k) { return k !== CACHE && k.indexOf("invite-") === 0; });
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })).then(function () { return hadOld; });
  }).then(function (hadOld) {
    return self.clients.claim().then(function () { return self.clients.matchAll({ type: "window" }); }).then(function (list) {
      if (hadOld) list.forEach(function (c) { try { c.navigate(c.url); } catch (err) {} });
    });
  }));
});
self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.destination === "audio" || req.headers.has("range") || /\.(mp3|m4a|aac|ogg|wav)$/i.test(url.pathname)) return;
  if (req.mode === "navigate" || /(^|\/)(index\.html)?$/.test(url.pathname)) {
    e.respondWith(fetch(req, { cache: "no-store" }).then(function (res) {
      if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
      return res;
    }).catch(function () { return caches.match(req).then(function (hit) { return hit || caches.match("./index.html"); }); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (res) { if (res && res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); } return res; }).catch(function () { return hit; });
    return hit || net;
  }));
});
