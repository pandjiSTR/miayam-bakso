// Hanya navigasi publik. Permintaan API, lampiran, peta dan halaman privat tidak disimpan.
self.addEventListener('fetch', event => {
  const req=event.request
  const url=new URL(req.url)
  if (req.mode!=='navigate' || url.origin!==self.location.origin || url.search ||
    !['/','/info','/orders','/cart','/checkout'].includes(url.pathname)) return
  event.respondWith(fetch(req).catch(()=>new Response(`<!doctype html>
    <html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Tidak ada koneksi · Pak Dodo</title>
    <body style="font:1rem/1.6 system-ui;margin:20vh auto;padding:24px;max-width:420px">
    <h1>Koneksi terputus</h1><p>Hubungkan kembali ke internet untuk melihat menu dan status pesanan terbaru.</p>
    <a style="color:#b90000;font-weight:bold;display:inline-block;padding:12px 0" href="">Coba lagi</a></body></html>`,
    {headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})))
})
