/* 家庭财务规划 · 离线缓存
   程序文件存进手机，之后不联网也能打开。你的数据不在这里（数据只在本机存储里，加密保存，从不上传）。
   联网时：先拿最新版（所以更新马上生效）；不联网时：用存下来的那份。
   改版本号 = 通知手机有新版本。 */
const VERSION = "ffp-v4.0.43";
const FILES = ["./", "index.html", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  // 只删本软件自己以前版本的缓存（名字以 ffp- 开头）；同一个网站下别的软件的缓存不碰
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ffp-") && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(VERSION);
    try {
      const net = await Promise.race([fetch(req, { cache: "no-cache" }), new Promise((_, rej) => setTimeout(() => rej(new Error("slow")), 4000))]);
      if (net.ok && !net.redirected && net.type === "basic") cache.put(req, net.clone());
      return net;
    } catch {
      return (await cache.match(req, { ignoreSearch: true })) || (req.mode === "navigate" ? await cache.match("index.html") : undefined) || Response.error();
    }
  })());
});
