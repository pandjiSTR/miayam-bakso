import { chime } from './chime'
import { useRef,useEffect, useLayoutEffect, useState } from 'react'
import { Bike, Check, ChefHat, ClipboardCheck, Copy, Download, MessageCircle, ShoppingBag } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router'
import { OrderMessages, PaymentProof, Review } from './OrderMessages'
import { formatDateWib,formatTimeWib,formatRupiah } from '@/lib/format'
import { api, ApiError, endpoint } from '@/lib/warung'
import { distanceText, methodName, serviceNames } from '../cart/estimate'
import { PageHeading } from '../cart/OrderParts'
import { catalogStore, refreshCatalog } from '../catalog/useCatalog'
import { accessToken, amount, detail, remember, receiptSchema, summary, whatsapp, type Order } from './localOrders'

const states = {
  new: 'Baru', preparing: 'Diproses', ready: 'Siap', delivering: 'Diantar',
  completed: 'Selesai', cancelled: 'Dibatalkan',
}
const payments = {
  unpaid: 'Belum dibayar', pending_review: 'Menunggu verifikasi', paid: 'Lunas',
  refund_due: 'Perlu pengembalian', refunded: 'Dikembalikan',
}
function CopyButton({ text, label }: { text: string; label: string }) {
  const [result, setResult] = useState<'idle' | 'copied' | 'manual'>('idle')
  return (
    <div>
      <button className="text-action" onClick={async () => {
        try {
          await navigator.clipboard.writeText(text)
          setResult('copied')
        } catch {
          setResult('manual')
        }
      }}><Copy size={16} />{label}</button>
      <p role="status" className="hint">
        {result === 'copied' && 'Tersalin.'}
        {result === 'manual' && 'Salin secara manual dari kolom berikut.'}
      </p>
      {result === 'manual' && <textarea className="manual-copy" aria-label={label} readOnly
        value={text} onFocus={(e) => e.currentTarget.select()} />}
    </div>
  )
}


function QrImage({url,retry}: {url: string | null | undefined; retry: () => void}) {
  const [objectUrl, setObjectUrl] = useState('')
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!url) return
    let object = ''
    const controller = new AbortController()
    fetch(endpoint + url, { signal:controller.signal, referrerPolicy:'no-referrer',cache:'no-store' })
      .then(async r => {
        if (!r.ok) throw new Error()
        const blob = await r.blob()
        if (controller.signal.aborted) return
        object = URL.createObjectURL(blob)
        setFailed(false)
        setObjectUrl(object)
      }).catch(() => {if (!controller.signal.aborted) setFailed(true)})
    return () => {controller.abort(); if (object) URL.revokeObjectURL(object)}
  },[url])
  if (!url || failed) return <p role="alert">QR belum tersedia. <button className="text-action" onClick={retry}>Coba lagi</button></p>
  if (!objectUrl) return <p role="status">Memuat QR…</p>
  return <>
    <img className="mx-auto my-3" src={objectUrl} width="170" height="170" alt="QRIS warung" onError={() => setFailed(true)} />
    <a download="QRIS-Pak-Dodo" href={objectUrl} className="text-action"><Download size={16} />Unduh QRIS</a>
  </>
}

function Payment({order,token,refresh}: {order:Order; token:string; refresh:()=>void}) {
  const phone = catalogStore(s => s.data?.shop.whatsapp ?? null)
  const target = whatsapp(phone,order)
  const digital = order.method !== 'cash'
  const payable = order.payment_status === 'unpaid' && order.status !== 'cancelled'
  const info = order.instructions
  return (
    <aside>
      <details className="order-section receipt-box" open>
        <summary>Pembayaran</summary>
        <dl className="order-costs">
          <div><dt>Metode</dt><dd>{methodName(order.method, order.service)}</dd></div>
          <div><dt>Status pembayaran</dt><dd><span className="payment-tag" data-state={order.payment_status} role="status">{payments[order.payment_status]}</span></dd></div>
          <div><dt>Total</dt><dd>{formatRupiah(order.total)}</dd></div>
        </dl>
        {payable && order.method === 'qris' && <QrImage url={info.qr_url} retry={refresh}/>}
        {payable && order.method === 'transfer' && info.account_number && (
          <div className="mt-4">
            <strong>{info.bank_name} · {info.account_name}</strong>
            <p>{info.account_number}</p>
            <CopyButton text={info.account_number} label="Salin rekening" />
          </div>
        )}
        {payable && (digital ? <CopyButton text={String(order.total)} label="Salin nominal" />
          : <p className="mt-4">{order.service === 'delivery'
          ? 'Bayar tunai saat pesanan diterima.' : 'Bayar tunai di warung saat menerima pesanan.'}</p>)}
        <PaymentProof order={order} refresh={refresh} report={data=>api('report_payment',data,token)}
          request={data=>api('guest_message',data,token)}/>
        {order.payment_status === 'refund_due' && <p role="status">Hubungi warung untuk pengembalian dana.</p>}
      </details>
      {target && <a className="text-action" href={target} target="_blank" rel="noopener noreferrer">
        <MessageCircle size={18}/> Buka WhatsApp
      </a>}
      <CopyButton text={summary(order)} label="Salin ringkasan" />
    </aside>
  )
}

const stepIcons={new:ClipboardCheck,preparing:ChefHat,ready:ShoppingBag,delivering:Bike,completed:Check,cancelled:Check}
const progressText={
  new:'Pesanan diterima',preparing:'Pesanan sedang disiapkan',ready:'Pesanan sudah siap',
  delivering:'Pesanan dalam perjalanan',completed:'Pesanan selesai',cancelled:'Pesanan dibatalkan',
}

function Progress({order}:{order:Order}) {
  if (order.status==='cancelled') return <p className="notice"><strong>Dibatalkan</strong> · Periksa bagian pembayaran untuk informasi dana.</p>
  const steps:Order['status'][]=['new','preparing','ready']
  if (order.service==='delivery') steps.push('delivering')
  steps.push('completed')
  const current=steps.indexOf(order.status)
  return <><h3 className="progress-title" role="status">{progressText[order.status]}</h3>
    <ol className="order-progress" data-complete={order.status==='completed'} aria-label="Progres pesanan">
    {steps.map((step,i)=>{
      const Icon=i<current?Check:stepIcons[step]
      return <li key={step} aria-current={i===current?'step':undefined} data-done={i<=current}>
      <span aria-hidden="true"><Icon size={18} strokeWidth={2.4}/></span>
      {step==='new'?'Masuk':states[step]}
    </li>})}
  </ol></>
}

function Updates({order,checked}:{order:Order;checked:Date}) {
  const [sound,enable]=useState(false)
  const [error,fail]=useState('')
  const audio=useRef<AudioContext|null>(null)
  const state=order.status+order.payment_status
  const previous=useRef(state)
  useEffect(()=>()=>{void audio.current?.close();audio.current=null},[])
  useEffect(()=>{
    if(previous.current!==state && sound && audio.current?.state==='running')chime(audio.current)
    previous.current=state
  },[state,sound])
  const active=['new','preparing','ready','delivering'].includes(order.status)
  const paid=order.method==='cash'?undefined:order.timeline?.find(t=>t.value==='paid')?.at
  const start=order.timeline?.find(t=>t.value==='preparing')?.at??paid??order.created_at
  const ready=new Date(Math.max(Date.parse(start),order.prep_at?Date.parse(order.prep_at):0)+(order.eta??0)*60000)
  const waiting=order.method!=='cash' && order.payment_status!=='paid'
  return <div className="order-updates">
    {active && order.shop?.busy && <p className="hint">Warung sedang ramai. Waktu persiapan bisa lebih lama.</p>}
    {order.eta && ['new','preparing'].includes(order.status) && <p className="prep-time">{waiting?
      'Estimasi persiapan '+order.eta+' menit setelah pembayaran dikonfirmasi.':
      ready>checked?'Perkiraan siap pukul '+formatTimeWib(ready):'Melewati estimasi awal. Hubungi warung untuk kabar terbaru.'}</p>}
    <p className="hint">Diperbarui pukul {formatTimeWib(checked)}</p>
    {active && <button className="text-action" aria-pressed={sound} onClick={async()=>{
      if(sound)return enable(false)
      try{const ctx=audio.current??=new AudioContext();await ctx.resume();chime(ctx);enable(true);fail('')}
      catch{fail('Suara belum diizinkan browser.')}
    }}>{sound?'Matikan suara status':'Aktifkan suara status'}</button>}
    {order.timeline?.length ? <details><summary>Riwayat status</summary>
      {order.timeline.map((t,i)=><div className="between" key={i}>
        <strong>{t.value==='paid'?'Pembayaran lunas':t.value==='new'?'Pesanan masuk':states[t.value]}</strong>
        <small>{formatDateWib(new Date(t.at))} · {formatTimeWib(new Date(t.at))} WIB</small>
      </div>)}
    </details>:null}
    {order.payment_status==='paid' && order.status!=='cancelled' &&
      <button className="text-action" onClick={async()=>{
        try{fail('');await (await import('../admin/pdf')).receiptPdf({...order,change:null},80)}
        catch{fail('Struk belum berhasil dibuat. Coba lagi.')}
      }}><Download size={17}/>Unduh struk PDF</button>}
    {error && <p role="alert">{error}</p>}
  </div>
}

function lookup(reference:string, hash:string) {
  try {
    const saved = accessToken(localStorage,reference,hash)
    if (hash || saved) return saved
    return accessToken(localStorage,reference,sessionStorage.getItem('pak-dodo.link.'+endpoint+reference) ?? '')
  } catch { return null }
}

export function OrderStatus() {
  const {reference = ''} = useParams()
  const {hash} = useLocation()
  const [token] = useState(() => lookup(reference,hash))
  const [checked,stamp]=useState(()=>new Date())
  const [order,setOrder] = useState<Order | null>(null)
  const [error,setError] = useState('')
  const [attempt,setAttempt] = useState(0)
  function refresh() { setAttempt(n => n+1) }

  useLayoutEffect(() => {
    if (!hash) return
    if (token) {
      try { sessionStorage.setItem('pak-dodo.link.'+endpoint+reference,hash) }
      catch { /* Status tetap bisa dimuat dari memori halaman. */ }
    }
    window.history.replaceState(window.history.state, '', window.location.pathname)
  }, [hash,reference,token])

  useEffect(() => {
    if (!token) return
    let timer: number
    let controller: AbortController | undefined
    let done = false
    let failures = 0
    async function check() {
      window.clearTimeout(timer)
      controller?.abort()
      if (document.hidden || done || !token) return
      controller = new AbortController()
      const {signal} = controller
      try {
        const next = receiptSchema.parse(await api('get_guest_order',{},token,signal))
        if (signal.aborted) return
        remember(localStorage,reference,token,next)
        try { sessionStorage.removeItem('pak-dodo.link.'+endpoint+reference) } catch { /* Sesi terbatas. */ }
        stamp(new Date())
        setOrder(next)
        setError('')
        failures = 0
        done = next.status === 'completed' || (next.status === 'cancelled' && next.payment_status !== 'refund_due')
      } catch (e) {
        if (signal.aborted) return
        failures++
        if (e instanceof ApiError && e.status === 403) {
          try { sessionStorage.removeItem('pak-dodo.link.'+endpoint+reference) } catch { /* Sesi terbatas. */ }
          setOrder(null)
          setError('Pesanan tidak dapat dibuka.')
          done = true
        } else setError('Status belum diperbarui. Periksa jaringan dan izin penyimpanan.')
      }
      if (!done && failures < 3) timer = window.setTimeout(check, failures ? 30000 : 8000)
    }
    void check()
    if (!catalogStore.getState().data) void refreshCatalog()
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online',check)
    return () => {
      controller?.abort()
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange',check)
      window.removeEventListener('online',check)
    }
  }, [token,reference,attempt])

  return (
    <div className="order-page">
      <meta name="referrer" content="no-referrer" />
      <PageHeading title="Status pesanan" back="/orders" />
      {error && <p className="notice" role="alert">{error} <button className="text-action" onClick={refresh}>Coba lagi</button></p>}
      {!token ? <section className="empty-order">
        <h2>Pesanan tidak dapat dibuka</h2>
        <p>Periksa tautan atau gunakan browser tempat kamu memesan.</p>
        <Link className="text-action" to="/orders">Lihat pesanan</Link>
      </section> : !order ? !error && <p role="status" className="loading-bar">Memuat pesanan…</p> : (
        <div className="order-layout receipt">
          <section className="order-section receipt-head">
            <div className="between">
              <h2>Pesanan #{order.order_no}</h2>
              <span className="payment-tag" data-state={order.payment_status}>{payments[order.payment_status]}</span>
            </div>
            <p className="hint">{serviceNames[order.service]}</p>
            <Progress order={order}/>
            <Updates order={order} checked={checked}/>
            {order.service === 'dine_in' && <p className="hint">Nomor pesanan juga menjadi nomor antrean.</p>}
            <OrderMessages order={order} refresh={refresh} request={data=>api('guest_message',data,token)}/>
            <details className="receipt-access">
              <summary>Simpan akses pesanan</summary>
              <p className="hint">Menghapus data browser akan menghapus akses di perangkat ini. Siapa pun dengan tautan ini bisa melihat pesanan, chat, dan bukti pembayaran. Simpan untuk diri sendiri.</p>
              <PrivateLink reference={reference} token={token}/>
            </details>
          </section>
          <section className="order-section receipt-items">
            <Review order={order} refresh={refresh} request={data=>api('guest_message',data,token)}/>
            <details className="receipt-box">
            <summary>Rincian pesanan</summary>
              {order.items.map((item, i) => (
                <div className="line-summary" key={i}>
                  <div className="between"><strong>{item.qty} × {item.product_name}</strong><strong>{formatRupiah(amount(item))}</strong></div>
                  {detail(item) && <p>{detail(item)}</p>}
                </div>
              ))}
              {order.distance_m !== null && <div className="between mt-4">
                Ongkir · {distanceText(order.distance_m)}<strong>{formatRupiah(order.delivery_fee)}</strong>
              </div>}
              <div className="between receipt-total">Total<strong>{formatRupiah(order.total)}</strong></div>
            </details>
            <Link className="text-action mt-4" to="/#menu">Kembali ke menu</Link>
          </section>
          <Payment order={order} token={token} refresh={refresh} />
        </div>
      )}
    </div>
  )
}

function PrivateLink({reference,token}:{reference:string;token:string}) {
  const [message,setMessage] = useState('')
  return <>
    <button className="text-action" onClick={async () => {
      try {
        await navigator.clipboard.writeText(location.origin + '/order/' + reference + '#' + token)
        setMessage('Tautan privat tersalin.')
      } catch { setMessage('Tidak bisa menyalin. Gunakan riwayat di browser ini.') }
    }}><Copy size={16}/>Salin tautan privat</button>
    <p role="status" className="hint">{message}</p>
  </>
}
