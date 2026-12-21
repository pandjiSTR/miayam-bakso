import { Fragment, useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { ChevronRight, ImagePlus, MessageCircle, Send, Star, X, ZoomIn } from 'lucide-react'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { formatDateWib,formatTimeWib } from '@/lib/format'
import { ApiError } from '@/lib/warung'
import { markRead, readCount, readKey, useReadRevision } from './readState'
import { unreadCount, type Order, type OrderMessage } from './localOrders'
import './messages.css'

type Request = (data:object)=>Promise<unknown>
type Props = {order:Order; request:Request; refresh:()=>void; owner?:boolean}
const standard=['Baik, kami catat ya, Kak.','Pesanan sedang disiapkan.','Pesanan sudah siap diambil.','Terima kasih, Kak!']
function replies(){
  try{return z.array(z.string().max(160)).min(1).max(8).parse(JSON.parse(localStorage.getItem('pak-dodo.quick')??'null'))}
  catch{return standard}
}
export function QuickSettings(){
  const [draft,edit]=useState(()=>replies().join('\n'))
  const [note,setNote]=useState('')
  return <details className="quick-settings"><summary>Atur balasan cepat</summary>
    <label>Satu balasan per baris, maksimal 8 di browser ini.
      <textarea rows={5} value={draft} onChange={e=>{edit(e.target.value);setNote('')}}/></label>
    <button className="owner-link" onClick={()=>{
      const values=[...new Set(draft.split('\n').map(v=>v.trim()).filter(Boolean))]
      if(!values.length || values.length>8 || values.some(v=>v.length>160))return setNote('Gunakan 1–8 balasan hingga 160 karakter per baris.')
      try{localStorage.setItem('pak-dodo.quick',JSON.stringify(values));window.dispatchEvent(new Event('quick-change'));setNote('Balasan disimpan.')}
      catch{setNote('Penyimpanan browser tidak tersedia.')}
    }}>Simpan balasan</button>
    <p role="status">{note}</p>
  </details>
}
const jpeg='data:image/jpeg;base64,'
const imageSchema=z.object({photo:z.string().max(524288).startsWith('/9j/')})

async function compress(file:File) {
  if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>8*1024**2) {
    throw new Error()
  }
  const bitmap=await createImageBitmap(file)
  try {
    const canvas=document.createElement('canvas')
    const ctx=canvas.getContext('2d')
    if (!ctx) throw new Error()
    for (const max of [1600,1280,960,720]) {
      const ratio=Math.min(1,max/Math.max(bitmap.width,bitmap.height))
      canvas.width=Math.max(1,Math.round(bitmap.width*ratio))
      canvas.height=Math.max(1,Math.round(bitmap.height*ratio))
      ctx.fillStyle='#fff'
      ctx.fillRect(0,0,canvas.width,canvas.height)
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
      const url=canvas.toDataURL('image/jpeg',0.82)
      if (url.startsWith(jpeg) && url.length<=524288+jpeg.length) return url.slice(jpeg.length)
    }
    throw new Error()
  } finally { bitmap.close() }
}

function Attachment({message,request}:{message:OrderMessage;request:Request}) {
  const dialog=useRef<HTMLDialogElement>(null)
  const [photo,setPhoto]=useState('')
  const [loading,setLoading]=useState(false)
  const [failed,setFailed]=useState(false)
  const label=message.kind==='proof'?'bukti pembayaran':'gambar chat'
  const preview=useRef<HTMLButtonElement>(null)
  function open() {
    if (!dialog.current?.open) dialog.current?.showModal()
    void fetchImage()
  }
  async function fetchImage() {
    if (photo || loading) return
    setFailed(false)
    setLoading(true)
    try {
      const result=imageSchema.parse(await request({kind:'image',id:message.id}))
      setPhoto(jpeg+result.photo)
    } catch { setFailed(true) }
    finally { setLoading(false) }
  }
  const load=useEffectEvent(()=>{if (!failed) void fetchImage()})
  useEffect(()=>{
    const node=preview.current
    if (!node) return
    if (typeof IntersectionObserver==='undefined') { load(); return }
    const observer=new IntersectionObserver(entries=>{
      if (entries.some(entry=>entry.isIntersecting)) {
        observer.disconnect()
        load()
      }
    })
    observer.observe(node)
    return ()=>observer.disconnect()
  },[])
  return <>
    <button type="button" ref={preview} className="message-link attachment" onClick={open}
      aria-label={'Lihat '+label} aria-haspopup="dialog">
      {photo ? <img alt="" src={photo}/> : <span>{failed?'Coba lagi':'Memuat gambar…'}</span>}
      <ZoomIn size={18}/>
    </button>
    <dialog ref={dialog} className="photo-dialog" aria-label={'Pratinjau '+label}>
      <button type="button" onClick={()=>dialog.current?.close()}><X size={20}/>Tutup</button>
      {loading && <p role="status">Memuat gambar…</p>}
      {failed && <p role="alert">Gambar tidak dapat dibuka. <button type="button" onClick={open}>Coba lagi</button></p>}
      {photo && <img alt={label} src={photo} onError={()=>{setPhoto('');setFailed(true)}}/>}
    </dialog>
  </>
}

function Composer({kind,request,refresh,owner=false}:{owner?:boolean;kind:OrderMessage['kind'];request:Request;refresh:()=>void}) {
  const [id,setId]=useState(()=>crypto.randomUUID())
  const [body,setBody]=useState('')
  const [photo,setPhoto]=useState('')
  const [stars,setStars]=useState(0)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState('')
  const [sent,setSent]=useState(false)
  const file=useRef<HTMLInputElement>(null)
  const review=kind==='review'
  const [quick,replaceQuick]=useState(replies)
  useEffect(()=>{
    if(!owner)return
    const load=()=>replaceQuick(replies())
    window.addEventListener('quick-change',load)
    return ()=>window.removeEventListener('quick-change',load)
  },[owner])
  const proof=kind==='proof'
  function change() {
    setId(crypto.randomUUID())
    setError('')
    setSent(false)
  }
  async function pick(image:File) {
    change()
    setBusy('Menyiapkan gambar…')
    setPhoto('')
    try { setPhoto(await compress(image)) }
    catch { setError('Pilih gambar JPG, PNG atau WebP hingga 8 MB yang dapat dibuka.') }
    finally { setBusy('') }
  }
  async function submit() {
    if (busy) return
    if (proof && !photo) return setError('Pilih gambar bukti pembayaran.')
    if (review && !stars) return setError('Pilih nilai 1 sampai 5 bintang.')
    if (kind==='chat' && !body.trim() && !photo) return setError('Tulis pesan atau pilih gambar.')
    setBusy('Mengirim…')
    setError('')
    try {
      const payload=proof?{id,photo}:{id,kind,body:body.trim(),photo:photo||undefined,rating:stars||undefined}
      const result=z.object({id:z.uuid()}).parse(await request(payload))
      if (result.id!==id) throw new Error()
      setSent(true)
      setId(crypto.randomUUID())
      setBody('')
      setPhoto('')
      refresh()
    } catch(e) {
      setError(e instanceof ApiError?e.message:'Pengiriman belum terkonfirmasi. Coba lagi.')
      refresh()
    } finally { setBusy('') }
  }
  if (sent && kind!=='chat') return <p role="status">{proof?'Bukti terkirim. Menunggu verifikasi warung.':'Terima kasih atas ulasanmu!'}</p>
  return <form className="message-form" data-kind={kind} onSubmit={e=>{e.preventDefault();void submit()}}>
    <fieldset disabled={!!busy}>
      {review && <>
        <legend>Bagaimana pesananmu?</legend>
        <div className="review-stars">{[1,2,3,4,5].map(n=>
          <button key={n} type="button" aria-label={n+' bintang'} aria-pressed={stars===n}
            onClick={()=>{change();setStars(n)}}><Star size={29} fill={stars>=n?'currentColor':'none'}/></button>)}</div>
        <p>Rating dan komentar akan tampil tanpa nama di Info Toko. Hindari data pribadi.</p>
      </>}
      {proof && <p>Unggah foto atau tangkapan layar. Tutupi saldo dan informasi lain yang tidak diperlukan.</p>}
      {owner && kind==='chat' && <select className="quick-reply" aria-label="Balasan cepat" value="" disabled={!!body.trim()}
        onChange={e=>{change();setBody(e.target.value)}}>
        <option value="">{body.trim()?'Hapus draf untuk memilih balasan':'Pilih balasan cepat'}</option>
        {quick.map(text=><option key={text}>{text}</option>)}
      </select>}
      {!proof && <textarea rows={review?3:1} maxLength={500} value={body} name={review?'komentar':'pesan'}
        aria-label={review?'Komentar (opsional)':'Pesan'} autoComplete="off"
        placeholder={review?'Tulis komentar (opsional)…':'Tulis pesan…'}
        onChange={e=>{change();setBody(e.target.value)}}/>}
      {photo && <div className="message-preview">
        <img src={jpeg+photo} alt="Pratinjau lampiran"/>
        <button type="button" className="message-link" onClick={()=>{change();setPhoto('')}}><X size={18}/>Hapus gambar</button>
      </div>}
      {!review && <input hidden type="file" ref={file} accept="image/jpeg,image/png,image/webp"
        aria-label={proof?'Berkas bukti pembayaran':'Berkas gambar chat'}
        onChange={e=>{
          const image=e.target.files?.[0]
          e.target.value=''
          if (image) void pick(image)
        }}/>}
      <div className="message-actions">
        {!review && <button type="button" className="message-link" onClick={()=>file.current?.click()}>
          <ImagePlus size={22}/><span className={proof?'':'sr-only'}>{photo?'Ganti gambar':'Pilih gambar'}</span>
        </button>}
        <Button type="submit" disabled={!!busy}>{kind==='chat' ?
          <><Send size={19}/><span className="sr-only">{busy || 'Kirim'}</span></> :
          busy || (proof?'Kirim bukti':'Kirim ulasan')}</Button>
      </div>
      {!review && <p>{busy || 'JPG, PNG atau WebP hingga 8 MB.'}</p>}
      {error && <p role="alert">{error}</p>}
      {sent && <span role="status" className="sr-only">Pesan terkirim.</span>}
    </fieldset>
  </form>
}

export function PaymentProof({order,request,refresh,owner=false,report}:Props & {report?:Request}) {
  const proof=order.messages?.findLast(m=>m.kind==='proof')
  const payable=order.payment_status==='unpaid' && order.status!=='cancelled'
  if (order.method==='cash' || (!proof && (!payable || owner))) return null
  return <section className="proof">
    <h3>Bukti pembayaran</h3>
    {proof && <Attachment key={proof.id} message={proof} request={request}/>}
    {proof && payable && <p>{owner?'Menunggu bukti baru.':'Dana belum ditemukan. Periksa kembali dan kirim bukti baru.'}</p>}
    {!owner && payable && report && <Composer key={'upload-'+(proof?.id ?? 'new')} kind="proof" request={report} refresh={refresh}/>}
  </section>
}

export function Review({order,request,refresh,owner=false}:Props) {
  const review=order.messages?.find(m=>m.kind==='review')
  if (order.status!=='completed' || (owner && !review)) return null
  return <section className="conversation review">
    <h3>{owner?'Ulasan pelanggan':'Ulasan pesanan'}</h3>
    {review ? <><strong>★ {review.rating} dari 5</strong><p>{review.body}</p>{order.reply && <blockquote className="shop-answer"><strong>Balasan warung</strong><p>{order.reply}</p></blockquote>}</>
      : <Composer kind="review" request={request} refresh={refresh}/>}
  </section>
}

export type OrderTab='detail'|'payment'|'chat'
type ChatProps=Props & {tab?: OrderTab; selectTab?:(tab:OrderTab)=>void;inline?:boolean}

export function OrderMessages({order,request,refresh,owner=false,tab,selectTab,inline}:ChatProps) {
  const chat=order.messages?.filter(m=>m.kind==='chat') ?? []
  const active=order.status!=='completed' && order.status!=='cancelled'
  const list=useRef<HTMLDivElement>(null)
  const dialog=useRef<HTMLDialogElement>(null)
  const follow=useRef(true)
  const self=owner?'admin':'guest'
  const last=chat.at(-1)
  const [open,setOpen]=useState(false)
  const shown=owner ? tab==='chat' : open
  const title=owner?'Chat dengan pelanggan':'Chat dengan warung'
  const key=readKey(order,self)
  useReadRevision()
  const synced=owner?order.admin_seen:order.guest_seen
  const other=(owner?order.guest_seen:order.admin_seen)??0
  const seen=Math.max(synced??0,readCount(key))
  const submitted=useRef('')
  const sync=useEffectEvent(()=>{
    if(!last || synced===undefined || synced>=chat.length || submitted.current===last.id) return
    submitted.current=last.id
    void request({kind:'read',id:last.id}).catch(()=>{submitted.current=''})
  })
  const unread=unreadCount(chat,self,seen)
  const size=chat.length
  useLayoutEffect(()=>{
    const modal=dialog.current
    if (!open || !modal) return
    modal.showModal()
    return ()=>modal.close()
  },[open])
  useEffect(()=>{
    const node=list.current
    if (!shown || !node) return
    function read(){
      if (document.hidden || !node || (!follow.current && last?.sender!==self)) return
      follow.current=true
      node.scrollTop=node.scrollHeight
      if (!size) return
      markRead(key,size)
      sync()
    }
    function scroll(){
      if (!node) return
      follow.current=node.scrollHeight-node.scrollTop-node.clientHeight<42
      if (follow.current) read()
    }
    read()
    node.addEventListener('scroll',scroll)
    document.addEventListener('visibilitychange',read)
    return ()=>{
      node.removeEventListener('scroll',scroll)
      document.removeEventListener('visibilitychange',read)
    }
  },[shown,size,last?.sender,self,key])
  const badge=unread>0 && <b className="unread" aria-label={unread+' pesan baru'}>{unread}</b>
  const conversation=<section className="conversation thread">
    <div className="between">
      <h3><MessageCircle size={20}/>{title}</h3>
      {!owner && <button type="button" className="text-action" aria-label="Tutup chat"
        onClick={()=>setOpen(false)}><X/></button>}
    </div>
    <div role="log" aria-label="Percakapan pesanan" ref={list}>
      {!size && <p className="chat-empty">Belum ada pesan. {active && 'Kirim teks atau gambar terkait pesanan ini.'}</p>}
      {chat.map((m,i)=><Fragment key={m.id}>
        {formatDateWib(new Date(chat[i-1]?.created_at??0))!==formatDateWib(new Date(m.created_at)) && <p className="hint text-center">{formatDateWib(new Date(m.created_at))}</p>}
        <div className="bubble" data-own={m.sender===self}>
        {m.has_photo && <Attachment message={m} request={request}/>}
        {m.body && <p>{m.body}</p>}
        <small>{m.sender===self?'Anda':owner?'Pelanggan':'Warung'} · {formatTimeWib(new Date(m.created_at))}{m.sender===self && i<other && ' · Dibaca'}</small>
      </div></Fragment>)}
    </div>
    {active ? <Composer owner={owner} kind="chat" request={request} refresh={refresh}/> : <p>Percakapan sudah ditutup.</p>}
  </section>
  if(inline) return conversation
  if (owner) return <>
    <div className="owner-tabs order-tabs" role="group" aria-label="Bagian pesanan">
      <button aria-pressed={tab==='detail'} onClick={()=>selectTab?.('detail')}>Detail</button>
      <button aria-pressed={tab==='payment'} onClick={()=>selectTab?.('payment')}>Pembayaran</button>
      <button aria-pressed={shown} onClick={()=>{follow.current=true;selectTab?.('chat')}}>Chat {badge}</button>
    </div>
    <div hidden={!shown}>{conversation}</div>
  </>
  if (!active && !size) return null
  return <>
    <button className="open-chat" aria-haspopup="dialog" onClick={()=>{follow.current=true;setOpen(true)}}>
      <MessageCircle size={21}/>{title} {badge}<ChevronRight size={18}/>
    </button>
    <dialog ref={dialog} className="chat-panel" aria-label={title}
      onCancel={e=>{e.preventDefault();setOpen(false)}}>{conversation}</dialog>
  </>
}
