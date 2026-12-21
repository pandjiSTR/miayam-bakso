import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Soup } from 'lucide-react'
import { api } from '@/lib/warung'
import { refreshCatalog } from '../catalog/useCatalog'
import { accessToken, receiptSchema, type Order } from './localOrders'
import { Button, buttonVariants } from '@/components/ui/button'
import { HistoryCard } from './HistoryCard'
import { listOrders } from './localOrders'

function load() {
  try { return listOrders(localStorage) } catch { return null }
}

export function Orders() {
  const [page,setPage]=useState(0)
  const [orders, setOrders] = useState(load)
  const [filter,choose]=useState('Semua')
  const [term,search]=useState('')
  const [details,setDetails]=useState<Record<string,Order|null>>({})
  const [limit,more]=useState(8)
  const match=orders?.filter(o=>o.number.toLowerCase().includes(term.trim().replace(/^#/,'').toLowerCase())) ?? []
  const subset=match.slice(0,limit)
  const ids=JSON.stringify(subset.filter(o=>!(o.reference in details)).slice(0,3).map(o=>o.reference))
  useEffect(()=>{if(orders?.length) void refreshCatalog()},[orders])
  useEffect(()=>{
    if(ids==='[]') return
    const controller=new AbortController()
    const refs:string[]=JSON.parse(ids)
    void Promise.all(refs.map(async ref=>{
      try {
        const token=accessToken(localStorage,ref,'')
        if(token) return [ref,receiptSchema.parse(await api('get_guest_order',{},token,controller.signal))]
      }catch{ /* Akses bisa diperiksa lagi di detail. */ }
      return [ref,null]
    })).then(rows=>{
      if(!controller.signal.aborted) setDetails(prev=>({...prev,...Object.fromEntries(rows)}))
    })
    return ()=>controller.abort()
  },[ids])
  function group(ref:string) {
    const status=details[ref]?.status
    return !status?'':status==='completed'?'Selesai':status==='cancelled'?'Dibatalkan':'Aktif'
  }
  const visible=subset.filter(o=>filter==='Semua'||group(o.reference)===filter)
    .sort((a,b)=>Number(group(b.reference)==='Aktif')-Number(group(a.reference)==='Aktif'))
  return (
    <div className="order-page narrow">
      <title>Pesanan · Mie Ayam Bakso Pak Dodo</title>
      <h1 className="text-3xl tracking-tight">Pesanan</h1>
      {!!orders?.length && <p className="hint mt-3">Riwayat hanya tersedia di browser ini. Menghapus data browser akan menghapus akses ke pesanan.</p>}
      {orders === null ? (
        <div className="notice" role="alert">
          <p>Riwayat tidak bisa dibuka. Izinkan penyimpanan di browser ini.</p>
          <Button onClick={() => setOrders(load())}>Coba lagi</Button>
        </div>
      ) : !orders.length ? (
        <section className="empty-order">
          <span className="grid size-24 place-items-center rounded-full bg-red-50 text-primary"><Soup size={56} strokeWidth={1.5}/></span>
          <h2>Belum ada pesanan</h2>
          <p className="hint">Mulai dengan semangkuk mi atau bakso favoritmu. Pesananmu akan muncul di browser ini.</p>
          <Link to="/#menu" className={buttonVariants()}>Lihat menu</Link>
        </section>
      ) : (
        <>
          <label className="field">Cari nomor pesanan<input type="search" value={term} onChange={e=>{search(e.target.value);setPage(0)}}/></label>
          <div className="flex flex-wrap gap-2 mt-3">{['Semua','Aktif','Selesai','Dibatalkan'].map(v=><button key={v} className="min-h-11 rounded-full px-3 text-sm font-semibold bg-muted aria-pressed:bg-primary aria-pressed:text-white" aria-pressed={filter===v} onClick={()=>{choose(v);setPage(0)}}>{v}</button>)}</div>
          {!visible.length && <p className="hint mt-5" role="status">{ids!=='[]'?'Memeriksa pesanan…':'Tidak ada yang cocok di riwayat yang dimuat.'}</p>}
          <ul className="mt-6">
            {visible.slice(page*4,page*4+4).map(entry=><HistoryCard key={entry.reference} entry={entry} order={details[entry.reference]}/>)}
          </ul>
          {visible.length>4 && <div className="between">
            <button className="text-action" disabled={!page} onClick={()=>setPage(page-1)}>Sebelumnya</button>
            <span>{page+1} / {Math.ceil(visible.length/4)}</span>
            <button className="text-action" disabled={(page+1)*4>=visible.length} onClick={()=>setPage(page+1)}>Berikutnya</button>
          </div>}
          {match.length>limit && <button className="text-action" onClick={()=>more(limit+8)}>Periksa 8 pesanan lebih lama</button>}
        </>
      )}
    </div>
  )
}
