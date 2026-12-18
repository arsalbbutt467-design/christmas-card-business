"use strict";

const CACHE_PREFIX = "evergreen-greetings-static-";
const CACHE_NAME = `${CACHE_PREFIX}v3`;
const STATIC_ASSETS = [
  "./style.css",
  "./script.js",
  "./pricing.js",
  "./contact-config.js",
  "./contact.js",
  "./manifest.json",
  "./offline.html",
  "./icons/favicon-32.png",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];
const STATIC_ASSET_URLS = new Set(
  STATIC_ASSETS.map((asset) => new URL(asset, self.registration.scope).href)
);
const OFFLINE_URL = new URL("./offline.html", self.registration.scope).href;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(Array.from(STATIC_ASSET_URLS)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => Promise.all(
        cacheNames
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") {
    return;
  }

  const requestUrl = new URL(request.url);
  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => caches.match(OFFLINE_URL).then((offlinePage) => {
        if (offlinePage) {
          return offlinePage;
        }
        return new Response("You are offline. Order submission requires an internet connection.", {
          status: 503,
          headers: { "Content-Type": "text/plain; charset=utf-8" }
        });
      }))
    );
    return;
  }

  if (!requestUrl.search && STATIC_ASSET_URLS.has(requestUrl.href)) {
    event.respondWith(
      caches.match(requestUrl.href).then((cachedAsset) => cachedAsset || fetch(request))
    );
  }
});
