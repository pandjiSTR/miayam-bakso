import { useEffect, useState } from 'react'
import { z } from 'zod'
import { api } from '@/lib/warung'
import { Clock, MapPin, Phone, Star, Truck } from 'lucide-react'
import { useCatalog } from '../catalog/useCatalog'
import { distanceText } from '../cart/estimate'
import { formatRupiah } from '@/lib/format'
import { ShopStatus } from './ShopStatus'

export function ShopInfo() {
  const {shop, rates} = useCatalog()
  return (
    <article className="mx-auto max-w-2xl px-5 py-8 sm:py-14">
      <title>{`Info Toko · ${shop.name}`}</title>
      <h1 className="text-3xl tracking-tight">Info Toko</h1>
      <p className="mt-2 font-semibold">{shop.name}</p>
      <section className="info-section">
        <h2><Clock />Jam layanan</h2>
        <ShopStatus />
        <p>Setiap hari, untuk makan di tempat dan ambil sendiri.</p>
      </section>
      <section className="info-section">
        <h2><MapPin />Alamat</h2>
        <p>{shop.address || 'Alamat warung belum tersedia.'}</p>
      </section>
      <section className="info-section">
        <h2><Phone />Kontak</h2>
        <p>{shop.whatsapp || 'Nomor WhatsApp belum tersedia.'}</p>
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
      <Reviews/>
    </article>
  )
}

const reviews=z.object({
  average:z.number().min(1).max(5).nullable(),count:z.int().nonnegative(),
  recent:z.array(z.object({body:z.string(),rating:z.int().min(1).max(5)})),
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
        <p><strong className="text-2xl">★ {result.average?.toLocaleString('id-ID',{minimumFractionDigits:1})}</strong> dari 5 · {result.count} penilaian</p>
        <ul className="divide-y">{result.recent.map((r,i)=><li key={i} className="py-4 wrap-anywhere">
          <strong className="text-sm">★ {r.rating} dari 5</strong>
          <p>{r.body}</p>
        </li>)}</ul>
      </>}
  </section>
}
