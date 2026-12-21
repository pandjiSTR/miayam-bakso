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
  return (
    <article className="shop-info">
      <title>{`Info Toko · ${shop.name}`}</title>
      <header className="info-cover">
        <img src="/images/sampul.jpg" width={1536} height={1024} alt="Ilustrasi mi ayam bakso"/>
        <small>Foto ilustrasi</small>
        <div><span><ShopLogo path={shop.logo_path}/></span>
          <div><h1>Info Toko</h1><p>{shop.name}</p></div>
        </div>
      </header>
      <div className="info-grid"><div>
      <section className="info-section">
        <h2><Clock />Jam layanan</h2>
        <ShopStatus />
        <p>Setiap hari, untuk makan di tempat dan ambil sendiri.</p>
      </section>
      <section className="info-section">
        <h2><MapPin />Alamat</h2>
        <p>{shop.address || 'Alamat warung belum tersedia.'}</p>
        {place && <a className="text-action" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(place)} target="_blank" rel="noreferrer">Buka Google Maps ↗</a>}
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
      </div><div><Reviews/><Install/></div></div>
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
