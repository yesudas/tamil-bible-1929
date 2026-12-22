/* StaticWebApp service worker: the app shell is cached when the app is installed, each chapter
   when it is first read. Chapters read once work offline. Version: 20261222183137 */
var CACHE = "bible-shell-20261222183137";   // the app files; chapters are kept in "bible-pages"
var SHELL = ["./", "index.html", "contents.html", "css/app.css", "js/app.js", "data/bible-information.js",
             "data/verse-of-day.js", "manifest.webmanifest", "images/favicon.png", "images/icon-192.png"];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(SHELL); })
    .then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (names) {
    return Promise.all(names.filter(function (n) { return n.indexOf("bible-shell-") === 0 && n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET" || request.url.indexOf(self.location.origin) !== 0) { return; }
  event.respondWith(caches.match(request).then(function (found) {
    var fresh = fetch(request).then(function (response) {
      if (response && response.status === 200) {
        var copy = response.clone();
        caches.open("bible-pages").then(function (cache) { cache.put(request, copy); });
      }
      return response;
    });
    return found || fresh;
  }));
});
