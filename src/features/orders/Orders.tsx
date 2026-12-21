import { useState } from 'react'
import { Link } from 'react-router'
import { ClipboardList } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { HistoryCard } from './HistoryCard'
import { listOrders } from './localOrders'

function load() {
  try { return listOrders(localStorage) } catch { return null }
}

export function Orders() {
  const [page,setPage]=useState(0)
  const [orders, setOrders] = useState(load)
  return (
    <div className="order-page narrow">
      <title>Pesanan · Mie Ayam Bakso Pak Dodo</title>
      <h1 className="text-3xl tracking-tight">Pesanan</h1>
      <p className="hint mt-3">Riwayat hanya tersedia di browser ini. Menghapus data browser akan menghapus akses ke pesanan.</p>
      {orders === null ? (
        <div className="notice" role="alert">
          <p>Riwayat tidak bisa dibuka. Izinkan penyimpanan di browser ini.</p>
          <Button onClick={() => setOrders(load())}>Coba lagi</Button>
        </div>
      ) : !orders.length ? (
        <section className="empty-order">
          <ClipboardList size={44} strokeWidth={1.5} />
          <h2>Belum ada pesanan</h2>
          <Link to="/#menu" className={buttonVariants()}>Lihat menu</Link>
        </section>
      ) : (
        <>
          <ul className="mt-6">
            {orders.slice(page*4,page*4+4).map(entry=><HistoryCard key={entry.reference} entry={entry}/>)}
          </ul>
          {orders.length>4 && <div className="between">
            <button className="text-action" disabled={!page} onClick={()=>setPage(page-1)}>Sebelumnya</button>
            <span>{page+1} / {Math.ceil(orders.length/4)}</span>
            <button className="text-action" disabled={(page+1)*4>=orders.length} onClick={()=>setPage(page+1)}>Berikutnya</button>
          </div>}
        </>
      )}
    </div>
  )
}
