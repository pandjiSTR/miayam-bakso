import { Activity } from './Operations'
import { Panel } from './shared'
import { useEffect, useRef, useState } from 'react'
import { chime } from '../orders/chime'
import { OrderMessages,QuickSettings } from '../orders/OrderMessages'
import { useRemote } from './useRemote'
import { Retry } from './shared'
import { Link,useLocation } from 'react-router'
import { Bell, MessageCircle, Search } from 'lucide-react'
import { formatTimeWib } from '@/lib/format'
import { readCount, readKey, useReadRevision } from '../orders/readState'
import { admin } from './client'
import { detailSchema, type Entry } from './model'
import { OrderPanel } from './Orders'
import { notify } from '@/components/Feedback'

type Summary={preview:string;time:string;count:number;answered:number;seen:number;product?:string|undefined}
export type Threads=Map<string,Summary>
export function useThreads(orders:Entry[]|undefined,dirty:Set<string>){
  const [threads,setThreads]=useState<Threads>(()=>new Map())
  const cache=useRef<Threads>(new Map())
  useEffect(()=>{
    if(!orders) return
    const controller=new AbortController()
    const rows=orders.filter(o=>o.channel==='web')
    const ids=new Set(rows.map(row=>row.id))
    const saved=cache.current
    for(const id of saved.keys()) if(!ids.has(id)) saved.delete(id)
    const changed=new Set(dirty)
    const all=dirty.has('*')
    dirty.clear()
    const jobs=rows.filter(o=>{
      const old=saved.get(o.id)
      return !old || all || changed.has(o.id) || (old.answered<old.count)!==!!o.awaiting_reply
    })
    const pending=new Set(jobs.map(o=>o.id))
    async function worker(){
      while(jobs.length && !controller.signal.aborted){
        const row=jobs.shift()
        if(!row) break
        try{
          const detail=detailSchema.parse(await admin('get_admin_order',{order_id:row.id},controller.signal))
          if(controller.signal.aborted) return
          const chat=detail.messages?.filter(m=>m.kind==='chat')??[]
          const last=chat.at(-1)
          saved.set(row.id,{preview:last?.body || (last?.has_photo?'Gambar':'Belum ada pesan'),
            time:last?.created_at??row.created_at,count:chat.length,product:detail.items[0]?.product_id,
            seen:detail.admin_seen??0,answered:chat.findLastIndex(m=>m.sender==='admin')+1})
          pending.delete(row.id)
          setThreads(new Map(saved))
        }catch{ /* Status antrean tetap tersedia saat pratinjau gagal. */ }
      }
    }
    if(!jobs.length) queueMicrotask(()=>{if(!controller.signal.aborted)setThreads(new Map(saved))})
    else for(let n=0;n<3;n++) void worker()
    return ()=>{
      controller.abort()
      for(const id of pending) dirty.add(id)
    }
  },[orders,dirty])
  return threads
}
export function unseen(row:Entry,t?:Summary){
  if(!t) return row.awaiting_reply?1:0
  return Math.max(0,t.count-Math.max(t.seen,t.answered,readCount(readKey(row,'admin'))))
}

type Props={orders:Entry[]|undefined;threads:Threads}
const kinds=['Pesanan baru','Periksa pembayaran','Chat pelanggan','Menunggu ≥15 menit']
type Alert={key:string;order:Entry;kind:number;at:number}
const readKeyAlerts='pak-dodo.notifikasi.v1'
function readAlerts(){
  try{
    const list:unknown=JSON.parse(localStorage.getItem(readKeyAlerts)??'[]')
    if(Array.isArray(list))return new Set(list.filter((k):k is string=>typeof k==='string'))
  }catch{ /* Tetap gunakan memori tab saat penyimpanan tidak tersedia. */ }
  return new Set<string>()
}
export function Alerts({orders,threads,connection,version,refresh}:Props & {connection:string;version:number;refresh:()=>void}){
  const [opened,open]=useState(false)
  const [selected,select]=useState<Alert>()
  const [only,filter]=useState(false)
  const [read,mark]=useState(readAlerts)
  const [now,tick]=useState(Date.now)
  const [sounds,setSounds]=useState<number[]>([])
  const audio=useRef<AudioContext|null>(null)
  const seen=useRef<Set<string>|null>(null)
  useReadRevision()
  useEffect(()=>{
    const timer=setInterval(()=>tick(Date.now()),15000)
    function sync(e:StorageEvent){if(e.key===readKeyAlerts)mark(readAlerts())}
    window.addEventListener('storage',sync)
    return ()=>{clearInterval(timer);window.removeEventListener('storage',sync);void audio.current?.close();audio.current=null}
  },[])
  const alerts:Alert[]=[]
  let total=0
  for(const order of orders??[]){
    const thread=threads.get(order.id)
    const count=unseen(order,thread)
    total+=count
    const at=Date.parse(order.created_at)
    function add(kind:number,time:number){
      alerts.push({key:order.id+'-'+kind+'-'+time,order,kind,at:time})
    }
    if(order.status==='new') add(0,at)
    if(order.payment_status==='pending_review')add(1,Date.parse(order.review_at??order.created_at))
    if(count && thread)add(2,Date.parse(thread.time))
    if(order.status==='new' && now-at>=900000)add(3,at+900000)
  }
  alerts.sort((a,b)=>b.at-a.at)
  const unread=alerts.filter(a=>!read.has(a.key))
  function acknowledge(rows:Alert[]){
    const next=new Set([...read,...rows.map(a=>a.key)].slice(-400))
    mark(next)
    try{localStorage.setItem(readKeyAlerts,JSON.stringify([...next]))}catch{ /* Hanya tab ini. */ }
  }
  useEffect(()=>{
    if(!orders)return
    const previous=seen.current
    seen.current=new Set(alerts.map(a=>a.key))
    const fresh=previous && alerts.find(a=>!previous.has(a.key)&&sounds.includes(a.kind))
    if(fresh && audio.current?.state==='running')chime(audio.current,fresh.kind)
  })
  async function toggle(kind:number){
    if(sounds.includes(kind)){setSounds(sounds.filter(k=>k!==kind));return}
    try{
      const context=audio.current??=new AudioContext()
      await context.resume()
      chime(context,kind)
      setSounds(prev=>[...prev,kind])
    }catch{notify('Browser belum mengizinkan suara')}
  }
  return <>
    <div className="owner-alerts">
      <button type="button" aria-label={'Pusat notifikasi, '+unread.length+' belum dibaca'} onClick={()=>open(true)}>
        <Bell size={20}/>{unread.length>0 && <b className="unread">{unread.length}</b>}
      </button>
      <Link aria-label={'Pusat chat, '+total+' pesan baru'} to="/admin/chat"><MessageCircle size={20}/>
        {total>0 && <b className="unread">{total}</b>}</Link>
    </div>
    {opened && <Panel title="Pusat notifikasi" close={()=>open(false)}>
      <div className="owner-row"><strong>{unread.length} belum dibaca</strong><span>{connection}</span></div>
      <div className="owner-tabs"><button aria-pressed={!only} onClick={()=>filter(false)}>Semua</button>
        <button aria-pressed={only} onClick={()=>filter(true)}>Belum dibaca</button></div>
      <button className="owner-link" disabled={!unread.length} onClick={()=>acknowledge(unread)}>Tandai semua dibaca</button>
      <ul className="alert-list">{(only?unread:alerts).map(a=><li key={a.key}>
        <button data-read={read.has(a.key)} onClick={()=>{acknowledge([a]);open(false);select(a)}}>
          <strong>{kinds[a.kind]} · #{a.order.order_no}</strong>
          <span>{formatTimeWib(new Date(a.at))}</span>
        </button>
      </li>)}</ul>
      {!(only?unread:alerts).length && <p className="owner-note">Tidak ada notifikasi {only?'baru':'aktif'}.</p>}
      <details className="sound-settings"><summary>Suara di tab ini · {sounds.length} aktif</summary>
        {kinds.map((kind,i)=><label className="owner-check" key={kind}><input type="checkbox" checked={sounds.includes(i)} onChange={()=>toggle(i)}/>{kind}</label>)}
      </details>
      <h3 className="mt-5">Aktivitas terbaru</h3>
      <Activity/>
    </Panel>}
    {selected && <OrderPanel id={selected.order.id} version={version} refresh={refresh} close={()=>select(undefined)}
      initialTab={selected.kind===1?'payment':selected.kind===2?'chat':'detail'}/>}
  </>
}
function ChatColumn({id,version,close,refresh}:{id:string;version:number;close:()=>void;refresh:()=>void}){
  const [details,toggle]=useState(false)
  const {data,error,refresh:reload}=useRemote(async signal=>detailSchema.parse(await admin('get_admin_order',{order_id:id},signal)),version)
  return <section className="chat-column">
    <div className="owner-row"><button className="owner-link" onClick={close} aria-label="Tutup panel">Kembali</button>
      {data && <><strong>#{data.order_no} · {data.customer_name}</strong>
        <button className="owner-link" onClick={()=>toggle(true)}>Detail</button></>}</div>
    {error && <Retry error={error} retry={reload}/>}
    {!data && !error && <p role="status">Memuat percakapan…</p>}
    {data && <OrderMessages inline owner tab="chat" order={data} request={body=>admin('admin_message',{...body,order_id:id})}
      refresh={()=>{reload();refresh()}}/>}
    {details && <OrderPanel id={id} initialTab="detail" version={version} refresh={refresh} close={()=>toggle(false)}/>}
  </section>
}

export function Inbox({orders,threads,version,refresh}:Props & {version:number;refresh:()=>void}){
  const {search:query}=useLocation()
  const [filter,choose]=useState(query==='?filter=reply'?'Belum dibalas':'Semua')
  const [term,search]=useState('')
  const [id,select]=useState('')
  useReadRevision()
  const list=orders?.filter(o=>o.channel==='web' &&
    (filter==='Semua' || (filter==='Belum dibalas'?o.awaiting_reply:unseen(o,threads.get(o.id))>0)) &&
    [o.customer_name,o.order_no,threads.get(o.id)?.preview].some(v=>v?.toLowerCase().includes(term.trim().toLowerCase().replace(/^#/,''))))
    .sort((a,b)=>Date.parse(threads.get(b.id)?.time??b.created_at)-Date.parse(threads.get(a.id)?.time??a.created_at))
  return <>
    <title>Pusat chat · Pak Dodo</title>
    <div className="owner-heading"><h1>Pusat chat</h1><button className="owner-link" onClick={refresh}>Muat ulang</button></div>
    <p className="owner-sub">Semua pesanan web aktif. Lihat riwayat percakapan lama di rincian pesanan.</p>
    <QuickSettings/>
    <div className="chat-grid" data-open={!!id}><div className="chat-index">
    <label className="owner-search my-5"><Search size={19}/><input type="search" aria-label="Cari percakapan"
      placeholder="Nama, nomor atau pesan terakhir" value={term} onChange={e=>search(e.target.value)}/></label>
    <div className="stage-filter">{['Semua','Belum dibaca','Belum dibalas'].map(f=>
      <button key={f} aria-pressed={filter===f} onClick={()=>choose(f)}>{f}</button>)}</div>
    {!list ? <p className="loading-bar" role="status">Memuat percakapan…</p> : !list.length?
      <section className="owner-empty"><MessageCircle/><h2>{term||filter!=='Semua'?'Percakapan tidak ditemukan':'Belum ada pesanan web aktif'}</h2></section>:
      <ul className="inbox-list">{list.map(o=>{
        const t=threads.get(o.id)
        const n=unseen(o,t)
        return <li key={o.id}><button onClick={()=>select(o.id)} aria-pressed={id===o.id}>
          <span className="inbox-avatar">{(o.customer_name?.trim()[0]||'P').toUpperCase()}</span>
          <span><strong>#{o.order_no} · {o.customer_name||'Pelanggan'}</strong>
            <small>{t?.preview??(o.awaiting_reply?'Menunggu balasan':'Lihat percakapan')}</small></span>
          <span>{formatTimeWib(new Date(t?.time??o.created_at))}
            {n>0 && <b className="unread">{n}</b>}{o.awaiting_reply && !n && <small>Belum dibalas</small>}</span>
        </button></li>
      })}</ul>}
    </div>
    {id ? <ChatColumn key={id} id={id} version={version} refresh={refresh} close={()=>select('')}/>:
      <div className="chat-blank"><MessageCircle size={42}/><h2>Pilih percakapan</h2><p>Buka pesanan di sebelah kiri untuk membalas pelanggan.</p></div>}</div>
  </>
}
