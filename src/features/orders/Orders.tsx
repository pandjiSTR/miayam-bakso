import { useState } from 'react'
import { Link } from 'react-router'
import { ChevronRight, ClipboardList } from 'lucide-react'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatDateWib, formatTimeWib } from '@/lib/format'
import { listOrders } from './localOrders'

function load() {
  try { return listOrders(localStorage) } catch { return null }
}

export function Orders() {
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
        <ul className="mt-6 divide-y">
          {orders.map((order) => {
            const date = new Date(order.created)
            return (
              <li key={order.reference}>
                <Link className="history-order justify-between" to={`/order/${order.reference}`}>
                  <div>
                    <strong>Pesanan {order.number}</strong>
                    <p className="hint">{formatDateWib(date)} · {formatTimeWib(date)}</p>
                  </div>
                  <ChevronRight aria-hidden="true" size={19} />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
