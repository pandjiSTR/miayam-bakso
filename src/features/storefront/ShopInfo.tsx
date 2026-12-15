import { Clock, MapPin, Phone, Truck } from 'lucide-react'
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
    </article>
  )
}
