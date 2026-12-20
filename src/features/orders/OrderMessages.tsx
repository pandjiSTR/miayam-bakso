import { useEffect, useRef, useState } from 'react'
import { ImagePlus, MessageCircle, Send, Star, X, ZoomIn } from 'lucide-react'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { formatTimeWib } from '@/lib/format'
import { ApiError } from '@/lib/warung'
import type { Order, OrderMessage } from './localOrders'
import './messages.css'

type Request = (data:object)=>Promise<unknown>
type Props = {order:Order; request:Request; refresh:()=>void; owner?:boolean}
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
  async function open() {
    dialog.current?.showModal()
    if (photo || loading) return
    setFailed(false)
    setLoading(true)
    try {
      const result=imageSchema.parse(await request({kind:'image',id:message.id}))
      setPhoto(jpeg+result.photo)
    } catch { setFailed(true) }
    finally { setLoading(false) }
  }
  return <>
    <button type="button" className="message-link" onClick={open}><ZoomIn size={17}/>Lihat {label}</button>
    <dialog ref={dialog} className="photo-dialog" aria-label={'Pratinjau '+label}>
      <button type="button" onClick={()=>dialog.current?.close()}><X size={20}/>Tutup</button>
      {loading && <p role="status">Memuat gambar…</p>}
      {failed && <p role="alert">Gambar tidak dapat dibuka. <button type="button" onClick={open}>Coba lagi</button></p>}
      {photo && <img alt={label} src={photo} onError={()=>{setPhoto('');setFailed(true)}}/>}
    </dialog>
  </>
}

function Composer({kind,request,refresh}:{kind:OrderMessage['kind'];request:Request;refresh:()=>void}) {
  const [id,setId]=useState(()=>crypto.randomUUID())
  const [body,setBody]=useState('')
  const [photo,setPhoto]=useState('')
  const [stars,setStars]=useState(0)
  const [error,setError]=useState('')
  const [busy,setBusy]=useState('')
  const [sent,setSent]=useState(false)
  const file=useRef<HTMLInputElement>(null)
  const review=kind==='review'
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
  return <form className="message-form" onSubmit={e=>{e.preventDefault();void submit()}}>
    <fieldset disabled={!!busy}>
      {review && <>
        <legend>Bagaimana pesananmu?</legend>
        <div className="review-stars">{[1,2,3,4,5].map(n=>
          <button key={n} type="button" aria-label={n+' bintang'} aria-pressed={stars===n}
            onClick={()=>{change();setStars(n)}}><Star size={29} fill={stars>=n?'currentColor':'none'}/></button>)}</div>
        <p>Rating dan komentar akan tampil tanpa nama di Info Toko. Hindari data pribadi.</p>
      </>}
      {proof && <p>Unggah foto atau tangkapan layar. Tutupi saldo dan informasi lain yang tidak diperlukan.</p>}
      {!proof && <textarea rows={2} maxLength={500} value={body} name={review?'komentar':'pesan'}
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
          <ImagePlus size={20}/>{photo?'Ganti gambar':'Pilih gambar'}
        </button>}
        <Button type="submit" disabled={!!busy}>{busy || (proof?'Kirim bukti':review?'Kirim ulasan':<><Send size={16}/>Kirim</>)}</Button>
      </div>
      {!review && <p>JPG, PNG atau WebP hingga 8 MB.</p>}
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
    {!owner && payable && report && <Composer key={proof?.id} kind="proof" request={report} refresh={refresh}/>}
  </section>
}

export function OrderMessages({order,request,refresh,owner=false}:Props) {
  const chat=order.messages?.filter(m=>m.kind==='chat') ?? []
  const review=order.messages?.find(m=>m.kind==='review')
  const active=order.status!=='completed' && order.status!=='cancelled'
  const list=useRef<HTMLDivElement>(null)
  const follow=useRef(true)
  const self=owner?'admin':'guest'
  const last=chat.at(-1)
  useEffect(()=>{
    const node=list.current
    if (node && (follow.current || last?.sender===self)) node.scrollTop=node.scrollHeight
  },[last?.id,last?.sender,self])
  return <>
    {order.status==='completed' && (!owner || review) && <section className="conversation">
      <h3>{owner?'Ulasan pelanggan':'Ulasan pesanan'}</h3>
      {review ? <><strong>★ {review.rating} dari 5</strong><p>{review.body}</p></>
        : <Composer kind="review" request={request} refresh={refresh}/>}
    </section>}
    {(active || chat.length>0) && <section className="conversation">
      <h3><MessageCircle size={20}/>{owner?'Chat dengan pelanggan':'Chat dengan warung'}</h3>
      <div role="log" aria-label="Percakapan pesanan" ref={list}
        onScroll={e=>{const n=e.currentTarget;follow.current=n.scrollHeight-n.scrollTop-n.clientHeight<50}}>
        {chat.map(m=><div className="bubble" data-own={m.sender===self} key={m.id}>
          <small>{m.sender===self?'Anda':owner?'Pelanggan':'Warung'} · {formatTimeWib(new Date(m.created_at))}</small>
          {m.body && <p>{m.body}</p>}
          {m.has_photo && <Attachment message={m} request={request}/>}
        </div>)}
      </div>
      {!chat.length && <p>Belum ada pesan. Kirim teks atau gambar terkait pesanan ini.</p>}
      {active ? <Composer kind="chat" request={request} refresh={refresh}/> : <p>Percakapan sudah ditutup.</p>}
    </section>}
  </>
}
