import { matchesMenu } from '../catalog/search'
import { useState } from 'react'
import { Plus, Search, Flame } from 'lucide-react'
import { useCatalog } from '../catalog/useCatalog'
import type { Product } from '@/features/catalog/catalog'
import { ProductPhoto } from '@/features/catalog/ProductPhoto'
import { ProductDetail } from '@/features/catalog/ProductDetail'
import { ServicePicker } from '@/features/cart/ServicePicker'
import { useWebCart } from '@/features/cart/webCart'
import { Link } from 'react-router'
import { formatRupiah } from '@/lib/format'

export function Menu() {
  const {categories, products} = useCatalog()
  const [tab, setCategory] = useState('Semua')
  const category = categories.includes(tab) ? tab : 'Semua'
  const [selected, setSelected] = useState<Product | null>(null)
  const pending = useWebCart((s) => s.pending)
  const [term,search]=useState('')
  const [popular,filter]=useState(false)
  const hasPopular=products.some(p=>p.bestseller && p.available && (category==='Semua' || category===p.category))
  const onlyPopular = popular && hasPopular
  const visible = products.filter(p=>(category==='Semua'||p.category===category) &&
    (!onlyPopular || (p.bestseller && p.available)) && matchesMenu(p.name,term))

  return (
    <section id="menu" aria-label="Menu" className="menu">
      {pending ? (
        <div className="notice">
          <p>Periksa hasil pesanan sebelumnya untuk melanjutkan.</p>
          <Link className="text-action" to="/checkout">Periksa pesanan</Link>
        </div>
      ) : <ServicePicker />}
      <div className="menu-title"><h2>Menu warung</h2><span>{visible.length} pilihan</span></div>
      <div className="menu-filters">
        <label><Search size={19}/><input type="search" value={term} onChange={e=>search(e.target.value)} placeholder="Cari menu…" aria-label="Cari menu"/></label>
        {hasPopular && <button aria-pressed={popular} onClick={()=>filter(!popular)}><Flame size={18}/>Terlaris</button>}
      </div>
      <div className="categories" role="group" aria-label="Kategori menu">
        {categories.map((label) => (
          <button
            type="button" key={label} aria-pressed={category === label}
            onClick={() => {setCategory(label);filter(false)}}
          >
            {label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="sr-only">{visible.length} menu dalam kategori {category}</p>
      <ul className="menu-grid">
        {visible.map((p) => (
          <li key={p.code}>
            <button
              className="menu-product" type="button" disabled={!p.available || Boolean(pending)}
              aria-label={`${p.available ? 'Tambah' : 'Habis'} ${p.name}, ${formatRupiah(p.price)}${p.available && p.bestseller ? ', Terlaris' : p.available && p.recommended ? ', Rekomendasi' : ''}`}
              aria-haspopup="dialog" onClick={() => setSelected(p)}
            >
              <span className="product-image">
                <ProductPhoto product={p} />
                {!p.available ? <span className="badge bg-zinc-800">Habis</span>
                  : p.bestseller ? <span className="badge bg-primary">Terlaris</span> : p.recommended && <span className="badge bg-amber-900">Rekomendasi</span>}
              </span>
              <span className="product-name">{p.name}</span>
              <span className="product-price">{formatRupiah(p.price)}</span>
              <span className="product-add"><Plus size={21} /></span>
            </button>
          </li>
        ))}
      </ul>
      {visible.length === 0 && <p role="status" className="menu-empty">
        {term.trim() ? <>“{term.trim()}” tidak ditemukan{onlyPopular ? ' pada menu terlaris' : ''}{category === 'Semua' ? '' : ` di kategori ${category}`}.</> : 'Belum ada menu di kategori ini.'}
        {term.trim() && <button className="text-action" onClick={()=>{if(onlyPopular)filter(false);else search('')}}>{onlyPopular?'Lihat semua hasil':'Hapus pencarian'}</button>}
      </p>}

      {selected && <ProductDetail product={selected} onDismiss={() => setSelected(null)} />}
    </section>
  )
}
