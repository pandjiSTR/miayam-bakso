import { useLayoutEffect } from 'react'
import { ArrowLeft, ShoppingBag } from 'lucide-react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { formatRupiah } from '@/lib/format'
import { brand } from '@/features/catalog/catalog'
import { estimate, lineDescription } from './estimate'
import { linePrice, type Line } from './line'
import { useWebCart } from './webCart'

export function PageHeading({ title, back }: { title: string; back: string }) {
  useLayoutEffect(() => { window.scrollTo(0, 0) }, [])
  return (
    <header className="order-heading">
      <title>{`${title} · ${brand}`}</title>
      <Link to={back} aria-label="Kembali"><ArrowLeft /></Link>
      <h1>{title}</h1>
    </header>
  )
}

export function EmptyCart() {
  return (
    <div className="order-page">
      <PageHeading title="Keranjang" back="/#menu" />
      <section className="empty-order">
        <ShoppingBag size={44} strokeWidth={1.5} />
        <h2>Keranjang masih kosong</h2>
        <Link to="/#menu" className={buttonVariants()}>Lihat menu</Link>
      </section>
    </div>
  )
}

export function LineSummary({ line, compact = false }: { line: Line; compact?: boolean }) {
  return (
    <div className="line-summary">
      <div className="between">
        <strong>{compact && `${line.qty} × `}{line.product.name}</strong>
        <strong>{formatRupiah(linePrice(line))}</strong>
      </div>
      {line.product.kind === 'food' && <p>{lineDescription(line)}</p>}
      {line.note && <p>Catatan · {line.note}</p>}
    </div>
  )
}

export function CostSummary({ lines }: { lines: Line[] }) {
  const service = useWebCart((s) => s.service)
  const destination = useWebCart((s) => s.destination)
  const cost = estimate(lines, service, destination)
  return (
    <section className="order-section">
      <h2>Rincian biaya</h2>
      <dl className="order-costs">
        <div><dt>Produk</dt><dd>{formatRupiah(cost.product)}</dd></div>
        {service !== 'dine_in' && <div><dt>Kemasan</dt><dd>{cost.packaging ? formatRupiah(cost.packaging) : 'Gratis'}</dd></div>}
        {cost.sets > 0 && <div><dt>Alat makan × {cost.sets}</dt><dd>{formatRupiah(cost.cutlery)}</dd></div>}
        {service === 'delivery' && (
          <div><dt>Ongkir</dt><dd>{cost.fee === null ? 'Dihitung setelah pilih lokasi' : formatRupiah(cost.fee)}</dd></div>
        )}
        <div><dt>{cost.total === null ? 'Subtotal' : 'Total'}</dt><dd>{formatRupiah(cost.total ?? cost.subtotal)}</dd></div>
      </dl>
    </section>
  )
}
