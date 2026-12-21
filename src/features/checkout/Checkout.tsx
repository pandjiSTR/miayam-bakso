import { useRef, useState } from 'react'
import { Banknote, Landmark, QrCode } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { formatRupiah } from '@/lib/format'
import { estimate, fieldErrors, methodName, serviceNames } from '@/features/cart/estimate'
import { CostSummary, EmptyCart, LineSummary, PageHeading } from '@/features/cart/OrderParts'
import { useWebCart } from '@/features/cart/webCart'
import { catalogStore, refreshCatalog, useCatalog } from '../catalog/useCatalog'
import { api, ApiError } from '../../lib/warung'
import { receiptSchema, remember, storePending } from '../orders/localOrders'
import { lineError } from '../cart/line'
import { makeRequest, recoverDraft } from './request'
import { ProductPhoto } from '../catalog/ProductPhoto'
import { Delivery } from './Delivery'

const methods = [['qris', QrCode], ['transfer', Landmark], ['cash', Banknote]] as const

export function Checkout() {
  const cart = useWebCart()
  const { lines, service, contact, destination, method, pending } = cart
  const navigate = useNavigate()
  const catalog = useCatalog()
  const {shop, methods: enabled} = catalog
  const stale = catalogStore(s => s.failed)
  const [busy, setBusy] = useState(false)
  const review=useRef<HTMLDialogElement>(null)
  const sending = useRef(false)
  const [problem, setProblem] = useState('')
  const [attempted,attempt]=useState(false)
  const [touched, setTouched] = useState({ name: false, phone: false })
  if (!lines.length && !pending) return <EmptyCart />

  const cost = estimate(lines, service, destination, shop.min_food_qty)
  const errors = fieldErrors(service, contact, destination)
  const nameError = touched.name ? errors.name : ''
  const phoneError = touched.phone ? errors.phone : ''
  const unavailable = stale ? 'Perbarui menu sebelum melanjutkan.'
    : !shop.open ? 'Toko sedang tutup.'
    : !enabled.length ? 'Belum ada metode pembayaran aktif.'
    : cart.reviewPackaging ? 'Periksa kemasan di keranjang.'
    : lines.some(lineError) ? 'Periksa kembali menu dan isian di keranjang.'
    : service === 'delivery' && !shop.delivery ? 'Pengantaran belum tersedia. Ubah layanan.'
    : cost.missing ? `Tambah ${cost.missing} porsi makanan lagi untuk diantar.`
    : ''
  const blocked=unavailable || errors.name || errors.phone || (cost.fee === null ? 'Konfirmasi titik pengantaran.' : '')
      || errors.address || (!method || !enabled.includes(method) ? 'Pilih metode pembayaran.' : '')

  function inspect(){
    if(!blocked){review.current?.showModal();return}
    attempt(true)
    setTouched({name:true,phone:true})
    const selector=errors.name?'[name=name]':errors.phone?'[name=phone]':cost.fee===null?'.map-choice':errors.address?'[name=alamat]':'[name=pembayaran]'
    const el=document.querySelector<HTMLElement>(selector)
    el?.focus({preventScroll:true})
    el?.scrollIntoView({block:'center'})
  }
  async function submit() {
    if (sending.current || (!pending && blocked)) return
    sending.current = true
    setBusy(true)
    setProblem('')
    try {
      const request = pending ?? makeRequest(cart)
      if (!pending) {
        storePending(request)
        useWebCart.setState({pending: request})
      }
      const order = receiptSchema.parse(await api('create_order', request.body, request.token))
      remember(localStorage, request.reference, request.token, order)
      storePending(null)
      if (useWebCart.getState().pending?.id === request.id) cart.reset()
      navigate('/order/' + request.reference, { replace: true })
    } catch (error) {
      if (error instanceof ApiError && [400,403,409].includes(error.status)) {
        storePending(null)
        useWebCart.setState({
          ...(!lines.length && pending ? recoverDraft(pending,catalog) : {}),
          pending:null, revised:true,
        })
        if (service === 'delivery') cart.setDestination({confirmed:false, quote:null})
        await refreshCatalog()
        setProblem(error.message)
      } else {
        setProblem(useWebCart.getState().pending
          ? 'Hasil belum pasti. Periksa jaringan dan izin penyimpanan, lalu coba lagi dengan permintaan yang sama.'
          : 'Izinkan penyimpanan sesi sebelum memesan.')
      }
    } finally {
      sending.current = false
      setBusy(false)
    }
  }

  const action = busy ? 'Menyimpan…' : 'Periksa Pesanan'
  return (
    <div className="order-page has-action">
      <PageHeading title="Checkout" back={pending ? '/orders' : '/cart'} />
      {pending ? (
        <div className="notice mx-auto max-w-lg" role="alert">
          <h2>{busy ? 'Menyimpan…' : 'Periksa pesanan'}</h2>
          <p className="my-3">Keranjang tetap tersimpan sampai pesanan terkonfirmasi.</p>
          {problem && <p className="error-message">{problem}</p>}
          <Button disabled={busy} onClick={submit}>{busy ? 'Mohon tunggu…' : 'Coba lagi'}</Button>
        </div>
      ) : (
        <div className="order-layout">
          <fieldset className="min-w-0 checkout-steps" disabled={busy}>
            <section className="order-section">
              <div className="between"><h2 data-done>Layanan</h2><Link className="text-action" to="/cart" aria-label="Ubah layanan">Ubah</Link></div>
              <p>{serviceNames[service]}</p>
            </section>
            <section className="order-section">
              <h2 data-done={!errors.name && !errors.phone}>Data pelanggan</h2>
              <p className="hint">Gunakan nama yang mudah dipanggil saat pesanan siap.</p>
              <label className="field">Nama singkat
                <input name="name" autoComplete="off" required placeholder="Nama pemesan"
                  maxLength={80} value={contact.name} onChange={(e) => cart.setContact({ name: e.target.value })}
                  onBlur={() => setTouched({ ...touched, name: true })}
                  aria-invalid={Boolean(nameError)} aria-describedby="nama-error" />
              </label>
              <p id="nama-error" className="error-message">{nameError}</p>
              <label className="field">WhatsApp{service === 'dine_in' && ' (opsional)'}
                <input type="tel" name="phone" autoComplete="off" required={service !== 'dine_in'}
                  maxLength={22} placeholder="08… atau +628…" value={contact.phone}
                  onChange={(e) => cart.setContact({ phone: e.target.value })}
                  onBlur={() => setTouched({ ...touched, phone: true })}
                  aria-invalid={Boolean(phoneError)} aria-describedby="ponsel-error" />
              </label>
              <p id="ponsel-error" className="error-message">{phoneError}</p>
            </section>
            {service === 'delivery' && shop.delivery && <Delivery addressError={errors.address} attempted={attempted} />}
            <section className="order-section"><details open>
              <summary>Pesanan · {lines.reduce((n,l)=>n+l.qty,0)} item</summary>
              <div className="between"><Link className="text-action" to="/cart" aria-label="Ubah pesanan">Ubah</Link></div>
              {lines.map((line, i) => <div className="checkout-row" key={i}><div className="cart-photo"><ProductPhoto product={line.product}/></div><LineSummary line={line} compact /></div>)}</details>
            </section>
            <section className="order-section">
              <h2 data-done={!!method && enabled.includes(method)}>Metode pembayaran</h2>
              {method && method!=='cash' && <p className="hint">Unggah bukti pembayaran setelah membuat pesanan.</p>}
              {methods.filter(([value]) => enabled.includes(value)).map(([value, Icon]) => (
                <label className="payment-choice" key={value}>
                  <Icon size={21} />
                  {methodName(value, service)}
                  <input type="radio" name="pembayaran" checked={method === value}
                    onChange={() => cart.setMethod(value)} />
                </label>
              ))}
            </section>
          </fieldset>
          <aside>
            <CostSummary lines={lines} />
            {cart.revised && <p className="notice" role="alert">Periksa rincian terbaru dan setujui kembali sebelum memesan.</p>}
            <div className="order-action">
              {problem || unavailable || (attempted && blocked) ? <p role="status">{unavailable || problem || blocked}</p> :
                <p className="neutral">Periksa rincian sebelum mengirim pesanan.</p>}
              <dialog ref={review} className="checkout-confirm" aria-labelledby="check-title">
                <h2 id="check-title">Konfirmasi pesanan</h2>
                <p>{contact.name} · {serviceNames[service]}</p>
                {contact.phone && <p>{contact.phone}</p>}
                {service==='delivery' && <p>{destination.address} {destination.landmark}</p>}
                {lines.map((line,i)=><LineSummary key={i} line={line} compact/>)}
                <CostSummary lines={lines}/>
                {method && <p>{methodName(method,service)}</p>}
                <Button className="w-full mt-4" disabled={!!blocked || busy} onClick={()=>{review.current?.close();void submit()}}>{cart.revised?'Setujui & Buat Pesanan':'Buat Pesanan'}</Button>
                <button className="text-action w-full" onClick={()=>review.current?.close()}>Periksa lagi</button>
              </dialog>
              {stale && <button className="text-action" onClick={refreshCatalog}>Muat ulang menu</button>}
              <Button className="w-full" disabled={busy || stale || !shop.open || !enabled.length || cart.reviewPackaging || !!cost.missing || lines.some(lineError) || (service==='delivery' && !shop.delivery)} onClick={inspect}>
                {action}{!busy && cost.total !== null && ` · ${formatRupiah(cost.total)}`}
              </Button>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}
