import { useEffect, useState } from 'react'
import { notify } from '@/components/Feedback'
import { Link } from 'react-router'
import { Clock3, MapPin, MessageCircle, Search, ClipboardList } from 'lucide-react'
import { formatDateWib, formatRupiah, formatTimeWib } from '@/lib/format'
import { Button, buttonVariants } from '@/components/ui/button'
import { distanceText, methodName, serviceNames } from '../cart/estimate'
import { amount, detail } from '../orders/localOrders'
import { OrderMessages, PaymentProof, Review, type OrderTab } from '../orders/OrderMessages'
import { ReceiptActions } from './Documents'
import { CashInput } from './CashInput'
import type { Threads } from './Inbox'
import { catalogStore, refreshCatalog } from '../catalog/useCatalog'
import { admin } from './client'
import { defaultTab, detailSchema, nextAction, paymentLabel, phoneLink, queueSchema, statusLabel, type Detail, type Entry } from './model'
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
        notify(type==='payment'?'Pembayaran diperbarui':'Status pesanan diperbarui')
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
  | {mode?:'manage';id:string;initialTab:OrderTab;refresh:()=>void}
  | {mode:'history';id:string}
  | {mode:'payment';number:string;done:(order:Detail)=>void}
)

export function OrderPanel(props:OrderPanelProps) {
  const {version,close}=props
  const [tab,selectTab]=useState<OrderTab>(props.mode==='payment'?'payment':props.mode==='history'?'detail':props.initialTab)
  const query=props.mode==='payment'?{order_no:props.number}:{order_id:props.id}
  const {data:o,error,refresh:reload}=useRemote(async signal=>
    detailSchema.parse(await admin('get_admin_order',query,signal)),version)
  const estimate=useSave()
  const wa=phoneLink(o?.phone ?? null)
  const split=o?.channel==='web' && props.mode!=='payment'
  const reason=o?.events.find(e=>e.new_value==='cancelled')?.reason
  return <Panel title={o?'Pesanan '+o.order_no:'Rincian pesanan'} close={close}>
    {error && <Retry error={error} retry={reload}/>}
    {!o && !error && <p className="loading-bar" role="status">Memuat pesanan…</p>}
    {o && props.mode==='payment' && o.channel!=='web' ? <p role="alert">Nomor ini bukan pesanan web.</p> : o && <>
      <div className="owner-row"><strong>{o.customer_name || 'Antrean '+o.order_no}</strong><PayStatus order={o}/></div>
      <p>{serviceNames[o.service]} · {statusLabel[o.status]} · {formatTimeWib(new Date(o.created_at))}</p>
      {split && <OrderMessages key={o.id} owner order={o} refresh={reload} tab={tab} selectTab={selectTab}
        request={data=>admin('admin_message',{...data,order_id:o.id})}/>}
      <div className="order-pane" hidden={split && tab!=='detail'}>
        {split && props.mode!=='history' && ['new','preparing'].includes(o.status) && <section className="owner-note">
          <h3>Estimasi persiapan</h3>
          <p className="owner-sub">Menit hingga siap. Pelanggan akan melihat perkiraan terbaru.</p>
          <div className="owner-tabs">{[10,15,20,30,45].map(minutes=><button key={minutes} aria-pressed={o.eta===minutes}
            aria-label={'Estimasi '+minutes+' menit'} disabled={estimate.busy} onClick={()=>estimate.run(async()=>{
              await admin('admin_message',{kind:'estimate',order_id:o.id,minutes})
              reload()
              notify('Estimasi diperbarui')
            })}>{minutes}</button>)}</div>
          {estimate.error && <p role="alert">{estimate.error}</p>}
        </section>}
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
        <ReceiptActions order={o}/>
        {split && <Review owner order={o} refresh={reload} request={data=>admin('admin_message',{...data,order_id:o.id})}/>}
      </div>
      <div className="order-pane" hidden={split && tab!=='payment'}>
        {split && <div className="owner-row"><strong>Total</strong><strong>{formatRupiah(o.total)}</strong></div>}
        <p className="owner-sub">Pembayaran · {methodName(o.method,o.service)}</p>
        {o.instructions.bank_name && <p>{o.instructions.bank_name} · {o.instructions.account_name} · {o.instructions.account_number}</p>}
        {o.change!==null && <p>Kembalian {formatRupiah(o.change)}</p>}
        {o.channel==='web' && <PaymentProof owner order={o} refresh={reload}
          request={data=>admin('admin_message',{...data,order_id:o.id})}/>}
      </div>
      <div hidden={split && tab==='chat'}>
        {props.mode!=='history' && <DetailActions order={o} paymentOnly={props.mode==='payment'}
          done={props.mode==='payment'?props.done:()=>{props.refresh();close()}} refresh={reload}/>}
      </div>
    </>}
  </Panel>
}

const stages=['new','preparing','ready','delivering'] as const
type QueueProps={filter:string|null;threads:Threads;failed:boolean;active:Entry[]|undefined;version:number;refresh:()=>void}
export function Orders(props:QueueProps) {
  const [tab,setTab]=useState<Tab>('active')
  const [search,setSearch]=useState('')
  const filter=props.filter
  const [review,setReview]=useState(filter==='verify')
  const [selected,select]=useState<{id:string;initialTab:OrderTab}>()
  const history=useRemote(async signal=>tab==='active'?[]:queueSchema.parse(await admin('list_orders',{tab},signal)),tab+props.version)
  const [stage,setStage]=useState(filter==='new'||filter==='late'?filter:'')
  const orders=tab==='active'?props.active:history.data
  const [board,showBoard]=useState(false)
  const [service,choose]=useState('')
  useEffect(()=>{if(!catalogStore.getState().data)void refreshCatalog()},[])
  return <>
    <title>Pesanan · Mie Ayam Bakso Pak Dodo</title>
    <div className="owner-heading"><h1>Pesanan</h1><button className="owner-link" onClick={props.refresh}>Muat ulang</button></div>
    <div className="owner-tabs" role="group" aria-label="Status pesanan">
      {tabs.map(([key,title])=><button key={key} aria-pressed={tab===key}
        onClick={()=>{if(tab!==key)history.setData(undefined);setTab(key);choose('');setStage('');setReview(false)}}>
          {title}{(key==='active'?props.active:tab===key?orders:null) && <span className="tab-count" aria-hidden="true">
            {key==='active'?props.active?.length:orders?.length}</span>}
        </button>)}
    </div>
    <div className="order-filters">
      <label className="owner-search"><Search aria-hidden="true" size={20}/>
        <input type="search" aria-label="Cari nomor atau nama" placeholder="Cari nomor atau nama" value={search}
          onChange={e=>setSearch(e.target.value)}/></label>
      <select value={service} className="category-select" aria-label="Filter layanan" onChange={e=>choose(e.target.value)}>
        <option value="">Semua layanan</option>
        {Object.entries(serviceNames).map(([value,name])=><option key={value} value={value}>{name}</option>)}
      </select>
      {tab==='active' && <button className="board-toggle" aria-pressed={board && !stage}
        onClick={()=>{showBoard(!board || !!stage);setStage('')}}>Kanban</button>}
      {tab==='active' && <label className="owner-check"><input type="checkbox" checked={review}
        onChange={e=>setReview(e.target.checked)}/>Perlu verifikasi</label>}
    </div>
    {tab==='active' && props.active && props.active.length>0 && <div className="stage-filter" role="group" aria-label="Tahap pesanan">
      <button aria-pressed={!stage} onClick={()=>setStage('')}>Semua · {props.active.length}</button>
      <button aria-pressed={stage==='late'} onClick={()=>setStage('late')}>Menunggu ≥15 menit</button>
      {stages.map(key=><button key={key} aria-pressed={stage===key} onClick={()=>setStage(key)}>
        {statusLabel[key]} · {props.active?.filter(o=>o.status===key).length}
      </button>)}
    </div>}
    {history.error && tab!=='active' && <Retry error={history.error} retry={history.refresh}/>}
    <Queue threads={props.threads} board={board && tab==='active' && !stage} service={service} orders={orders} stage={stage} key={tab} failed={tab==='active'?props.failed:!!history.error} tab={tab} search={search.trim().toLowerCase()} review={review} select={select}/>
    {selected && <OrderPanel {...selected} version={props.version} refresh={props.refresh} close={()=>select(undefined)}/>}
  </>
}

function Queue({threads,board,service,orders,failed,stage,tab,search,review,select}: {
  threads:Threads;board:boolean;service:string;failed:boolean;orders:Entry[]|undefined;stage:string;tab:Tab;search:string;review:boolean;select:(value:{id:string;initialTab:OrderTab})=>void
}) {
  const products=catalogStore(s=>s.data?.products)
  const [now,setNow]=useState(Date.now)
  useEffect(()=>{
    if(tab!=='active') return
    const timer=window.setInterval(()=>setNow(Date.now()),30000)
    return ()=>clearInterval(timer)
  },[tab])
  const filtered=orders?.filter(o=>(!service||o.service===service) && (!stage || o.status===stage || (stage==='late' && o.status==='new' && now-Date.parse(o.created_at)>=900000)) && (!review || o.payment_status==='pending_review') &&
    (o.order_no.toLowerCase().includes(search.replace(/^#/,''))||o.customer_name?.toLowerCase().includes(search)))
  function cards(list:Entry[]){
    return list.map(o=>{
      const photo=products?.find(p=>p.id===threads.get(o.id)?.product)?.photo
      const delayed=tab==='active' && o.status==='new' && now-Date.parse(o.created_at)>=15*60000
      return <li data-late={delayed} className="queue-card" key={o.id}>
        <div className="owner-row"><h2>#{o.order_no} · {o.customer_name || 'Kasir'}</h2>
          <p className="owner-sub"><Clock3 size={15}/>{tab==='active'?elapsed(o.created_at,now):formatDateWib(new Date(o.created_at))}
          </p></div>
        {delayed && <strong className="text-primary">Menunggu lebih dari 15 menit</strong>}
        <div className="owner-row">
          {tab==='active' && (photo?<img className="ticket-photo" alt="" src={photo}/>:
            <span className="ticket-photo" aria-hidden="true"><ClipboardList size={20}/></span>)}
          {serviceNames[o.service]}<PayStatus order={o}/>
        </div>
        <div className="owner-row"><p>{o.qty} item · {methodName(o.method,o.service)}</p><strong>{formatRupiah(o.total)}</strong></div>
        {tab==='active' && o.awaiting_reply && <button className="queue-chat" onClick={()=>select({id:o.id,initialTab:'chat'})}>
          <MessageCircle size={17}/> Chat menunggu balasan
        </button>}
        {o.rating && <strong>★ {o.rating} dari 5</strong>}
        <div className="owner-row"><strong className="order-stage" data-stage={o.status}>{statusLabel[o.status]}</strong>
          <Button onClick={()=>select({id:o.id,initialTab:defaultTab(o)})} aria-haspopup="dialog">{nextAction(o)}</Button>
        </div>
      </li>
    })
  }
  return <>
    {!filtered && !failed && <p role="status" className="loading-bar">Memuat pesanan…</p>}
    {filtered?.length===0 && <section className="owner-empty">
      <ClipboardList size={38}/>
      <h2>{review||search||stage||service?'Tidak ada hasil yang cocok':tab==='active'?'Belum ada pesanan aktif':'Belum ada pesanan di sini'}</h2>
      {tab==='active' && !search && !review && !stage && <Link className={buttonVariants()} to="/admin/pos">Buka kasir</Link>}
    </section>}
    {board && filtered?.length ? <div className="kanban">
      {stages.map(key=>{
        const items=filtered.filter(o=>o.status===key)
        return <section key={key}><h2>{statusLabel[key]} · {items.length}</h2><ul>{cards(items)}</ul></section>
      })}
    </div> : <ul className="queue-grid">{cards(filtered??[])}</ul>}
  </>
}
