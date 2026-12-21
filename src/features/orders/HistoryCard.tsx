import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router'
import { RotateCcw } from 'lucide-react'
import { api } from '@/lib/warung'
import { formatDateWib, formatRupiah, formatTimeWib } from '@/lib/format'
import { catalogStore, refreshCatalog } from '../catalog/useCatalog'
import { useWebCart } from '../cart/webCart'
import { accessToken, receiptSchema, type Order } from './localOrders'
import { repeatLines } from './reorder'

const labels={new:'Baru',preparing:'Diproses',ready:'Siap',delivering:'Diantar',completed:'Selesai',cancelled:'Dibatalkan'}
export function HistoryCard({entry}:{entry:{reference:string;number:string;created:number}}) {
  const [order,setOrder]=useState<Order|null>()
  const [busy,wait]=useState(false)
  const [error,fail]=useState('')
  const products=catalogStore(s=>s.data?.products)
  const navigate=useNavigate()
  const {reference,number,created}=entry
  useEffect(()=>{
    const controller=new AbortController()
    if (!catalogStore.getState().data) void refreshCatalog()
    async function read(){
      try {
        const token=accessToken(localStorage,reference,'')
        if(!token) throw new Error()
        const next=receiptSchema.parse(await api('get_guest_order',{},token,controller.signal))
        if (!controller.signal.aborted) setOrder(next)
      } catch { if(!controller.signal.aborted) setOrder(null) }
    }
    void read()
    return ()=>controller.abort()
  },[reference])
  const item=order?.items[0]
  const photo=products?.find(p=>p.id===item?.product_id)?.photo
  async function repeat(){
    if(!order || busy) return
    wait(true)
    fail('')
    await refreshCatalog()
    wait(false)
    const {data,failed}=catalogStore.getState()
    if(!data || failed) return fail('Menu terbaru tidak dapat dimuat. Coba lagi.')
    const result=repeatLines(order,data)
    if (!result.lines) return fail(result.error)
    const cart=useWebCart.getState()
    if(cart.pending) return fail('Periksa pesanan sebelumnya di keranjang terlebih dahulu.')
    if(cart.lines.length && !window.confirm('Ganti isi keranjang dengan pesanan ini?')) return
    const service=order.service==='delivery' && !data.shop.delivery?'pickup':order.service
    cart.reorder(result.lines,service)
    navigate('/cart')
  }
  const date=new Date(created)
  return <li className="past-order">
    <div className="between"><strong>Pesanan #{number}</strong>
      {order && <span className="payment-tag" data-state={order.status==='completed'?'paid':order.status==='cancelled'?'refund_due':''}>{labels[order.status]}</span>}</div>
    <p className="hint">{formatDateWib(date)} · {formatTimeWib(date)}</p>
    {order && item ? <div className="past-item">
      {photo && <img src={photo} width={62} height={62} alt=""/>}
      <div><strong>{item.qty} × {item.product_name}</strong>
        {order.items.length>1 && <p className="hint">+ {order.items.length-1} menu lainnya</p>}</div>
      <strong>{formatRupiah(order.total)}</strong>
    </div> : <p role="status" className="hint">{order===null?'Buka detail untuk memeriksa akses pesanan.':'Memuat rincian…'}</p>}
    {order?.status==='completed' && <p className="hint">Pesan lagi memakai harga terbaru. Periksa layanan dan isian di keranjang.</p>}
    <div className="between">
      <Link className="text-action" to={'/order/'+reference}>Lihat detail</Link>
      {order?.status==='completed' && <button className="text-action" disabled={busy} onClick={repeat}>
        <RotateCcw size={16}/>{busy?'Memeriksa…':'Pesan lagi'}</button>}
    </div>
    {error && <p role="alert" className="error-message">{error}</p>}
  </li>
}
