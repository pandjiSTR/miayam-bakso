import { useEffect, useState } from 'react'
import { z } from 'zod'
import { api } from '@/lib/warung'
import { Clock, MapPin, Phone, Star, Truck } from 'lucide-react'
import { useCatalog } from '../catalog/useCatalog'
import { distanceText } from '../cart/estimate'
import { formatRupiah } from '@/lib/format'
import { Install } from './Install'
import { ShopLogo } from '../catalog/ShopLogo'
import { ShopStatus } from './ShopStatus'

export function ShopInfo() {
  const {shop, rates} = useCatalog()
  const phone=shop.whatsapp?.replace(/\D/g,'').replace(/^0/,'62')
  const place=shop.pin ? shop.pin.lat+','+shop.pin.lng : shop.address
  const maps='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place || '')
  const [shared,notice]=useState('')
  return (
    <article className="shop-info">
      <title>{`Info Toko · ${shop.name}`}</title>
      <header className="info-cover">
        <img src="/images/sampul.jpg" width={2400} height={1600} alt="Mi ayam dan dua mangkuk bakso di atas meja kayu"/>
        <div><span><ShopLogo path={shop.logo_path}/></span>
          <div><h1>Info Toko</h1><p>{shop.name}</p></div>
        </div>
      </header>
      <div className="info-grid">
      <section className="info-section">
        <h2><Clock />Jam layanan</h2>
        <ShopStatus />
        <details className="faq"><summary>Jadwal lengkap (WIB)</summary>
          {['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu',...Object.keys(shop.hours??{}).filter(k=>k.length>1).sort()].map((day,i)=>{
            const slot=shop.hours?.[i<7?String(i+1):day]
            return <p key={day} className="flex justify-between gap-3"><span>{day}</span><strong>{slot==='off'?'Libur':slot?.replace('-','–')??shop.opens+'–'+shop.closes}</strong></p>
          })}
          <p className="hint">Tanggal khusus menggantikan jadwal mingguan. Periksa status toko sebelum memesan.</p>
        </details>
      </section>
      <div className="info-install"><Install/></div>
      <div><section className="info-section">
        <h2><MapPin />Alamat</h2>
        <p>{shop.address || 'Alamat warung belum tersedia.'}</p>
        {place && <a className="text-action" href={maps} target="_blank" rel="noreferrer">Buka Google Maps ↗</a>}
        {place && <div><button className="text-action" onClick={async()=>{
          try{
            if(navigator.share) await navigator.share({title:shop.name,url:maps})
            else {await navigator.clipboard.writeText(maps);notice('Tautan lokasi disalin.')}
          }catch(e){if(!(e instanceof DOMException && e.name==='AbortError')) notice('Buka Google Maps untuk membagikan lokasi.')}
        }}>Bagikan lokasi</button><span role="status" className="hint">{shared}</span></div>}
      </section>
      <section className="info-section">
        <h2><Phone />Kontak</h2>
        <p>{shop.whatsapp || 'Nomor WhatsApp belum tersedia.'}</p>
        {phone && /^628\d{7,12}$/.test(phone) && <a className="text-action" href={'https://wa.me/'+phone} target="_blank" rel="noreferrer">Hubungi lewat WhatsApp ↗</a>}
      </section>
      <section className="info-section">
        <h2><Truck />Pengantaran</h2>
        {!shop.delivery && <p className="font-semibold text-primary">Pengantaran sedang tidak tersedia.</p>}
        <p>Minimal {shop.min_food_qty} porsi makanan. Tarif dihitung dari jarak garis lurus hingga {distanceText(shop.radius)}.</p>
        <dl className="divide-y">
          {rates.map(({min_m, max_m, fee}) => (
            <div key={min_m} className="flex justify-between gap-3 py-3">
              <dt>{min_m ? distanceText(min_m) + ' hingga ' : ''}{max_m < shop.radius && 'kurang dari '}{distanceText(max_m)}</dt><dd className="font-semibold tabular-nums">{formatRupiah(fee)}</dd>
            </div>
          ))}
        </dl>
      </section>
      </div><div><section className="info-section faq">
        <h2>Pertanyaan umum</h2>
        <details><summary>Bagaimana cara memesan?</summary><p>Pilih layanan dan menu, lalu buka keranjang. Lengkapi data pesanan dan periksa rinciannya sebelum mengetuk Buat Pesanan. Pantau status dan chat di Pesanan.</p></details>
        <details><summary>Bagaimana mengonfirmasi pembayaran?</summary><p>Untuk pembayaran digital, unggah bukti di halaman pesanan. Pemilik akan memeriksa dana sebelum memproses pesanan.</p></details>
        <details><summary>Bisa mengubah atau membatalkan pesanan?</summary><p>Segera hubungi warung lewat chat pesanan. Tunggu konfirmasi pemilik untuk perubahan, pembatalan atau pengembalian dana.</p></details>
        <details><summary>Bagaimana privasi saya dijaga?</summary><p>Kontak dan lokasi dipakai untuk melayani pesanan. Chat dan bukti pembayaran hanya dapat dibuka oleh pemilik dan orang yang memiliki akses pesanan. Jangan bagikan tautan pribadi. Ulasan tampil tanpa nama, jadi hindari menulis data pribadi.</p><p>Riwayat tersimpan di browser ini. Menghapus data browser dapat menghilangkan akses pesanan.</p></details>
      </section><Reviews/></div></div>
    </article>
  )
}

const reviews=z.object({
  average:z.number().min(1).max(5).nullable(),count:z.int().nonnegative(),
  recent:z.array(z.object({body:z.string(),reply:z.string().optional(),rating:z.int().min(1).max(5)})),
})

function Reviews() {
  const [result,setResult]=useState<z.infer<typeof reviews> | null>()
  const [retry,setRetry]=useState(0)
  useEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    api('get_reviews',{},undefined,signal).then(value=>{
      if (!signal.aborted) setResult(reviews.parse(value))
    }).catch(()=>{if (!signal.aborted) setResult(null)})
    return ()=>controller.abort()
  },[retry])
  return <section className="info-section">
    <h2><Star/>Ulasan pelanggan</h2>
    {result===undefined ? <p role="status">Memuat ulasan…</p> : result===null ?
      <p role="alert">Ulasan belum dapat dimuat. <button className="text-action"
        onClick={()=>{setResult(undefined);setRetry(n=>n+1)}}>Coba lagi</button></p> :
      result.count===0 ? <p>Belum ada ulasan. Beri penilaian setelah pesanan selesai.</p> : <>
        {result.recent.length < result.count && <p className="hint">Rata-rata seluruh penilaian dan sebaran {result.recent.length} penilaian terbaru.</p>}
        <div className="review-summary">
          <div><strong>★ {result.average?.toLocaleString('id-ID',{minimumFractionDigits:1, maximumFractionDigits:1})}</strong>
            <p>{result.count} penilaian</p></div>
          <div>{[5,4,3,2,1].map(n=>{
            const count=result.recent.filter(r=>r.rating===n).length
            return <div className="rating-bar" key={n}>
              <span>{n} ★</span><meter aria-label={n+' bintang'} value={count} max={result.recent.length || 1}/><span>{count}</span>
            </div>
          })}</div>
        </div>
        <h3 className="mt-5">{result.recent.length < result.count ? result.recent.length+' penilaian terbaru' : 'Semua penilaian'}</h3>
        <ul className="divide-y">{result.recent.map((r,i)=><li key={i} className="py-4 wrap-anywhere">
          <strong className="stars" aria-label={r.rating+' dari 5 bintang'}>{'★'.repeat(r.rating)}<span>{'★'.repeat(5-r.rating)}</span></strong>
          <p>{r.body}</p>
          {r.reply && <blockquote className="shop-answer"><strong>Balasan warung</strong><p>{r.reply}</p></blockquote>}
        </li>)}</ul>
      </>}
  </section>
}
