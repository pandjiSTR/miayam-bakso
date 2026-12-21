import { useCatalog } from '../catalog/useCatalog'
import { initialLine, lineError } from './line'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Minus, Plus, Trash2 } from 'lucide-react'
import { ProductPhoto } from '@/features/catalog/ProductPhoto'
import { ProductDetail } from '@/features/catalog/ProductDetail'
import { formatRupiah } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { ServicePicker } from './ServicePicker'
import { CostSummary, EmptyCart, LineSummary, PageHeading } from './OrderParts'
import { useWebCart } from './webCart'
import { estimate } from './estimate'
import type { Line } from './line'

type Edit = { draft: Line; editIndex?: number }

export function Cart() {
  const [panel, setPanel] = useState<Edit | null>(null)
  const { lines, replace, service, selectService, destination, pending, reviewPackaging } = useWebCart()
  const navigate = useNavigate()
  const {shop, methods, products} = useCatalog()
  const {revised,add}=useWebCart()
  const drinks=products.filter(p=>p.kind==='drink' && p.available && !lines.some(l=>l.product.id===p.id))
  const { subtotal, missing } = estimate(lines, service, destination, shop.min_food_qty)
  const blocked = !shop.open ? 'Toko sedang tutup.' : !methods.length ? 'Pembayaran belum tersedia.'
    : service === 'delivery' && !shop.delivery ? 'Pilih layanan lain.'
    : lines.some(lineError) ? 'Periksa menu yang tidak tersedia atau isiannya.' : ''
  if (pending) return <Navigate to="/checkout" replace />
  if (!lines.length) return <EmptyCart />

  return (
    <div className="order-page has-action">
      <PageHeading title="Keranjang" back="/#menu" />
      <div className="order-layout">
        <div>
          <ServicePicker />
          <div className="between mt-5">
            <h2>Pesananmu</h2>
            <Link className="text-action" to="/#menu"><Plus size={18} /> Tambah menu</Link>
          </div>
          {revised && <p className="notice" role="status">Harga atau ketersediaan menu berubah. Periksa kembali pesananmu.</p>}
          <ul className="divide-y">
            {lines.map((line, index) => (
              <li key={index} className="cart-row" aria-label={`Baris ${index + 1}, ${line.product.name}`}>
                <div className="cart-photo"><ProductPhoto product={line.product} /></div>
                <div><LineSummary line={line} />{lineError(line) && <p className="error-message">{lineError(line)}</p>}</div>
                <div className="cart-tools">
                  <button className="text-action" onClick={() => setPanel({ draft: { ...line, noodleChoice: line.product.noodle_choice_required ? line.noodleChoice : null, options: line.options.filter(name => line.product.options.some(o => o.name === name)) }, editIndex: index })}>Ubah</button>
                  <button className="text-action remove" onClick={() => replace(index, null)}>
                    <Trash2 size={16} /> Hapus
                  </button>
                  <div className="quantity ml-auto" role="group" aria-label={`Jumlah ${line.product.name} baris ${index + 1}`}>
                    <button aria-label="Kurangi jumlah" disabled={line.qty === 1}
                      onClick={() => replace(index, { ...line, qty: line.qty - 1 })}><Minus size={17} /></button>
                    <output aria-label="Jumlah">{line.qty}</output>
                    <button aria-label="Tambah jumlah" onClick={() => replace(index, { ...line, qty: line.qty + 1 })}>
                      <Plus size={17} />
                    </button>
                  </div>
                </div>
                {line.product.kind === 'food' && (
                  <button className="text-action duplicate" onClick={() => setPanel({ draft: { ...line, qty: 1 } })}>
                    <Plus size={16} /> Tambah dengan isian berbeda
                  </button>
                )}
              </li>
            ))}
          </ul>
          {lines.some(l=>l.product.kind==='food') && drinks.length>0 && <section className="drink-picks">
            <h2>Tambah minuman?</h2>
            <div>{drinks.slice(0,2).map(p=><button key={p.id} onClick={()=>add(initialLine(p,service))} aria-label={'Tambah minuman '+p.name}>
              <span><ProductPhoto product={p}/></span><span>{p.name}<small>{formatRupiah(p.price)}</small></span><Plus size={18}/>
            </button>)}</div>
          </section>}
          <p className="hint mt-4">Keranjang disimpan di browser ini. Catatan dan data pelanggan tidak disimpan saat halaman dimuat ulang.</p>
        </div>
        <aside>
          <CostSummary lines={lines} />
          {missing > 0 && (
            <div className="notice" role="status">
              <strong>{shop.min_food_qty-missing} dari {shop.min_food_qty} porsi makanan</strong>
              <progress className="meal-progress" aria-label="Minimal pengantaran" max={shop.min_food_qty} value={shop.min_food_qty-missing}/>
              <p>Tambah {missing} porsi makanan lagi untuk diantar.</p>
              <div className="flex flex-wrap gap-x-5">
                <Link className="text-action" to="/#menu">Tambah menu</Link>
                <button className="text-action" onClick={() => selectService('pickup')}>Ambil sendiri</button>
              </div>
            </div>
          )}
          <div className="order-action">
            {blocked ? <p role="status">{blocked}</p>
              : reviewPackaging && <p>Periksa kemasan di bagian layanan.</p>}
            <div className="between">
              <span>Subtotal<strong>{formatRupiah(subtotal)}</strong></span>
              <Button disabled={Boolean(blocked) || missing > 0 || reviewPackaging} onClick={() => navigate('/checkout')}>Lanjut ke checkout</Button>
            </div>
          </div>
        </aside>
      </div>
      {panel && <ProductDetail product={panel.draft.product} {...panel} onDismiss={() => setPanel(null)} />}
    </div>
  )
}
