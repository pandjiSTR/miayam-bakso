import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Clock3, MapPin, MessageCircle, Search, ClipboardList } from 'lucide-react'
import { formatDateWib, formatRupiah, formatTimeWib } from '@/lib/format'
import { Button, buttonVariants } from '@/components/ui/button'
import { distanceText, methodName, serviceNames } from '../cart/estimate'
import { amount, detail } from '../orders/localOrders'
import { OrderMessages, PaymentProof } from '../orders/OrderMessages'
import { CashInput } from './CashInput'
import { admin } from './client'
import { detailSchema, nextAction, paymentLabel, phoneLink, queueSchema, statusLabel, type Detail, type Entry } from './model'
import { Panel, Retry, useSave } from './shared'
import { useRemote } from './useRemote'

const tabs=[['active','Aktif'],['completed','Selesai'],['cancelled','Dibatalkan']] as const
type Tab=typeof tabs[number][0]

function elapsed(created:string,now:number) {
  const minutes=Math.max(0,Math.floor((now-Date.parse(created))/60000))
  if (minutes<1) return 'Baru masuk'
  return minutes<60 ? minutes+' menit' : Math.floor(minutes/60)+' jam '+minutes%60+' menit'
}

function PayStatus({order}:{order:Entry|Detail}) {
  const status=order.payment_status
  return <span className="owner-pill" data-status={status}>{paymentLabel[status]}</span>
}

function DetailActions({order,done,refresh,paymentOnly}:{order:Detail;paymentOnly:boolean;done:(result:Detail)=>void;refresh:()=>void}) {
  const save=useSave()
  const [cancel,setCancel]=useState(false)
  const [reason,setReason]=useState('')
  const [cash,setCash]=useState('')
  const [confirmed,setConfirmed]=useState(false)
  const {status,payment_status:payment,method,total}=order
  const active=status!=='completed' && status!=='cancelled'
  const readyForPayment=paymentOnly || status==='delivering' || (status==='ready' && order.service!=='delivery')
  const takingCash=readyForPayment && payment==='unpaid' && method==='cash'
  const difference=Number(cash)-total
  const next=status==='new'?'preparing':status==='preparing'?'ready':
    status==='ready' && order.service==='delivery'?'delivering':'completed'

  if (paymentOnly && (!active || payment==='paid')) {
    return <p className="owner-note">{payment==='paid'?'Pesanan sudah lunas.':'Pesanan ini tidak dapat ditagih.'}</p>
  }

  function transition(type:'order'|'payment',value:string, extra:object={}) {
    void save.run(async ()=>{
      try {
        const result=await admin(type==='order'?'set_order_status':'set_payment_status',{
          order_id:order.id,expected:type==='order'?status:payment,status:value,...extra,
        })
        done(detailSchema.parse(result))
      } catch(e) {refresh();throw e}
    })
  }
  return <fieldset disabled={save.busy} className="owner-form order-controls">
    {save.error && <p role="alert" className="owner-alert">{save.error}</p>}
    {cancel && active ? <>
      <h3>Batalkan pesanan {order.order_no} · {formatRupiah(total)}?</h3>
      {payment==='paid' && <p>Dana perlu dikembalikan secara manual.</p>}
      <label>Alasan pembatalan<textarea value={reason} required maxLength={300}
        placeholder="Tulis alasan tanpa kontak pribadi" onChange={e=>setReason(e.target.value)}/></label>
      <div className="owner-row">
        <Button variant="ghost" onClick={()=>setCancel(false)}>Kembali</Button>
        <Button disabled={!reason.trim()} onClick={()=>transition('order','cancelled',{reason:reason.trim()})}>Ya, batalkan</Button>
      </div>
    </> : <>
      {payment==='refund_due' && <>
        <label className="owner-check"><input type="checkbox" checked={confirmed}
          onChange={e=>setConfirmed(e.target.checked)}/>Dana sudah dikembalikan secara manual</label>
        <Button disabled={!confirmed} onClick={()=>transition('payment','refunded',{confirmed})}>Catat pengembalian</Button>
      </>}
      {active && (payment==='pending_review' ? <>
        <p>Periksa penerimaan {formatRupiah(total)} melalui {methodName(method,order.service)} sebelum menandai lunas.</p>
        <Button onClick={()=>transition('payment','paid')}>Tandai lunas</Button>
        <Button variant="ghost" onClick={()=>transition('payment','unpaid')}>Dana belum masuk</Button>
      </> : takingCash ? <>
        <CashInput total={total} cash={cash} change={setCash}/>
        <Button disabled={!Number.isSafeInteger(Number(cash)) || difference<0}
          onClick={()=>transition('payment','paid',{cash_received:cash})}>Terima tunai</Button>
      </> : payment==='unpaid' && method!=='cash' ?
        <p className="owner-note">Tunggu pelanggan melaporkan pembayaran sebelum menyiapkan pesanan.</p> :
        <Button onClick={()=>transition('order',next)}>{nextAction(order)}</Button>)}
      {active && !paymentOnly && <details><summary>Tindakan lain</summary><button className="owner-link" onClick={()=>setCancel(true)}>Batalkan pesanan</button></details>}
    </>}
    {save.busy && <p role="status">Menyimpan…</p>}
  </fieldset>
}

type OrderPanelProps = {version:number;close:()=>void} & (
  | {mode?:'manage';id:string;refresh:()=>void}
  | {mode:'history';id:string}
  | {mode:'payment';number:string;done:(order:Detail)=>void}
)

export function OrderPanel(props:OrderPanelProps) {
  const {version,close}=props
  const query=props.mode==='payment'?{order_no:props.number}:{order_id:props.id}
  const {data:o,error,refresh:reload}=useRemote(async signal=>
    detailSchema.parse(await admin('get_admin_order',query,signal)),version)
  const wa=phoneLink(o?.phone ?? null)
  const reason=o?.events.find(e=>e.new_value==='cancelled')?.reason
  return <Panel title={o?'Pesanan '+o.order_no:'Rincian pesanan'} close={close}>
    {error && <Retry error={error} retry={reload}/>}
    {!o && !error && <p role="status">Memuat pesanan…</p>}
    {o && props.mode==='payment' && o.channel!=='web' ? <p role="alert">Nomor ini bukan pesanan web.</p> : o && <>
      <div className="owner-row"><strong>{o.customer_name || 'Antrean '+o.order_no}</strong><PayStatus order={o}/></div>
      <p>{serviceNames[o.service]} · {statusLabel[o.status]} · {formatTimeWib(new Date(o.created_at))}</p>
      {reason && <p className="owner-note">Alasan pembatalan · {reason}</p>}
      {o.service==='delivery' && o.lat!==null && o.lng!==null && <>
        <h3>Tujuan pengantaran</h3><p>{o.address}</p>
        {o.landmark && <p>Patokan · {o.landmark}</p>}
        <p>Radius {distanceText(o.distance_m ?? 0)}</p>
        <a className="owner-link" href={`https://www.google.com/maps?q=${o.lat},${o.lng}`} target="_blank" rel="noreferrer">
          <MapPin size={18}/> Buka Google Maps
        </a>
      </>}
      {wa && <a className="owner-link" href={wa} target="_blank" rel="noreferrer"><MessageCircle size={18}/>WhatsApp</a>}
      <section className="owner-lines">
        {o.items.map((i,n)=><div key={n}>
          <div className="owner-row"><strong>{i.qty} × {i.product_name}</strong><span>{formatRupiah(amount(i))}</span></div>
          {detail(i) && <p>{detail(i)}</p>}
        </div>)}
        {o.service==='delivery' && <div className="owner-row">Ongkir<span>{formatRupiah(o.delivery_fee)}</span></div>}
        <div className="owner-row"><strong>Total</strong><strong>{formatRupiah(o.total)}</strong></div>
      </section>
      <p className="owner-sub">Pembayaran · {methodName(o.method,o.service)}</p>
      {o.instructions.bank_name && <p>{o.instructions.bank_name} · {o.instructions.account_name} · {o.instructions.account_number}</p>}
      {o.change!==null && <p>Kembalian {formatRupiah(o.change)}</p>}
      {o.channel==='web' && <PaymentProof owner order={o} refresh={reload}
        request={data=>admin('admin_message',{...data,order_id:o.id})}/>}
      {props.mode!=='history' && <DetailActions order={o} paymentOnly={props.mode==='payment'}
        done={props.mode==='payment'?props.done:()=>{props.refresh();close()}} refresh={reload}/>}
      {o.channel==='web' && props.mode!=='payment' && <OrderMessages key={o.id} owner order={o} refresh={reload}
        request={data=>admin('admin_message',{...data,order_id:o.id})}/>}
    </>}
  </Panel>
}

type QueueProps={failed:boolean;active:Entry[]|undefined;version:number;refresh:()=>void}
export function Orders(props:QueueProps) {
  const [tab,setTab]=useState<Tab>('active')
  const [search,setSearch]=useState('')
  const [review,setReview]=useState(false)
  const [id,select]=useState('')
  return <>
    <title>Pesanan · Mie Ayam Bakso Pak Dodo</title>
    <div className="owner-heading"><h1>Pesanan</h1><button className="owner-link" onClick={props.refresh}>Muat ulang</button></div>
    <div className="owner-tabs" role="group" aria-label="Status pesanan">
      {tabs.map(([key,title])=><button key={key} aria-pressed={tab===key}
        onClick={()=>{setTab(key);setReview(false)}}>{title}</button>)}
    </div>
    <div className="order-filters">
      <label className="owner-search"><Search aria-hidden="true" size={20}/>
        <input type="search" aria-label="Cari nomor atau nama" placeholder="Cari nomor atau nama" value={search}
          onChange={e=>setSearch(e.target.value)}/></label>
      {tab==='active' && <label className="owner-check"><input type="checkbox" checked={review}
        onChange={e=>setReview(e.target.checked)}/>Perlu verifikasi</label>}
    </div>
    <Queue key={tab} {...props} tab={tab} search={search.trim().toLowerCase()} review={review} select={select}/>
    {id && <OrderPanel id={id} version={props.version} refresh={props.refresh} close={()=>select('')}/>}
  </>
}

function Queue({active,failed,version,tab,search,review,select}: QueueProps & {
  tab:Tab;search:string;review:boolean;select:(id:string)=>void
}) {
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{
    if(tab!=='active') return
    const timer=window.setInterval(()=>setNow(Date.now()),30000)
    return ()=>clearInterval(timer)
  },[tab])
  const history=useRemote(async signal=>tab==='active'?[]:queueSchema.parse(await admin('list_orders',{tab},signal)),version)
  const orders=tab==='active'?active:history.data
  const filtered=orders?.filter(o=>(!review || o.payment_status==='pending_review') &&
    (o.order_no.toLowerCase().includes(search.replace(/^#/,''))||o.customer_name?.toLowerCase().includes(search)))
  return <>
    {history.error && <Retry error={history.error} retry={history.refresh}/>}
    {!filtered && !history.error && !(tab==='active' && failed) && <p role="status">Memuat pesanan…</p>}
    {filtered?.length===0 && <section className="owner-empty">
      <ClipboardList size={38}/>
      <h2>{review||search?'Tidak ada hasil yang cocok':tab==='active'?'Belum ada pesanan aktif':'Belum ada pesanan di sini'}</h2>
      {tab==='active' && !search && !review && <Link className={buttonVariants()} to="/admin/pos">Buka kasir</Link>}
    </section>}
    <ul className="queue-grid">
      {filtered?.map(o=><li className="queue-card" key={o.id}>
        <div className="owner-row"><h2>#{o.order_no} · {o.customer_name || 'Kasir'}</h2>
          <p className="owner-sub"><Clock3 size={15}/>{tab==='active'?elapsed(o.created_at,now):formatDateWib(new Date(o.created_at))}
          </p></div>
        <div className="owner-row">{serviceNames[o.service]}<PayStatus order={o}/></div>
        <div className="owner-row"><p>{o.qty} item · {methodName(o.method,o.service)}</p><strong>{formatRupiah(o.total)}</strong></div>
        {tab==='active' && o.awaiting_reply && <strong className="text-primary">Pesan pelanggan menunggu balasan</strong>}
        {o.rating && <strong>★ {o.rating} dari 5</strong>}
        <div className="owner-row"><strong>{statusLabel[o.status]}</strong>
          <Button onClick={()=>select(o.id)} aria-haspopup="dialog">{nextAction(o)}</Button>
        </div>
      </li>)}
    </ul>
  </>
}
