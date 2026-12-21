import { restoreCart, saveCart } from '../cart/savedCart.ts'
import { create } from 'zustand'
import { api } from '../../lib/warung.ts'
import { useWebCart } from '../cart/webCart.ts'
import { parseCatalog, type Catalog } from './catalog.ts'

type State = { data: Catalog | null; failed: boolean; updated: number }
export const catalogStore = create<State>(() => ({ data: null, failed: false, updated: 0 }))

export function useCatalog() {
  const catalog = catalogStore(s => s.data)
  if (!catalog) throw new Error('Katalog belum tersedia.')
  return catalog
}

function reconcile(catalog: Catalog) {
  const {lines, pending, method, destination, revised} = useWebCart.getState()
  if (pending || !lines.length) return
  let changed = false
  const next = lines.map(line => {
    const product = catalog.products.find(p => p.id === line.product.id)
    if (!product) return { ...line, product: { ...line.product, available: false } }
    if (line.product.price !== product.price || line.product.paperBowlFee !== product.paperBowlFee ||
        line.product.name !== product.name) changed = true
    return { ...line, product }
  })
  const prev = catalogStore.getState().data
  const shippingChanged = prev && (JSON.stringify(prev.rates) !== JSON.stringify(catalog.rates)
    || JSON.stringify(prev.shop.pin) !== JSON.stringify(catalog.shop.pin) || prev.shop.min_food_qty !== catalog.shop.min_food_qty || !catalog.shop.delivery)
  useWebCart.setState({
    lines: next, revised: revised || changed,
    method: method && catalog.methods.includes(method) ? method : null,
    destination: shippingChanged ? { ...destination, confirmed: false, quote: null } : destination,
  })
}

let restored=false
// Penyegaran pasif (termasuk dari kasir) tidak boleh menimpa perubahan tab lain.
let applyingCatalog=false
useWebCart.subscribe((cart,prev)=>{
  if (applyingCatalog || cart.pending) return
  if (cart.lines!==prev.lines || cart.service!==prev.service || cart.reviewPackaging!==prev.reviewPackaging || prev.pending) saveCart(cart)
})

let loading: Promise<void> | undefined
export function refreshCatalog() {
  loading ??= api('get_catalog').then(value => {
    const data = parseCatalog(value)
    applyingCatalog=true
    try {
      if(!restored){
        restored=true
        const cart=useWebCart.getState()
        if(!cart.pending && !cart.lines.length){
          const draft=restoreCart(data.products)
          if(draft) useWebCart.setState(draft)
        }
      }
      reconcile(data)
    } finally {
      applyingCatalog=false
    }
    catalogStore.setState({ data, failed: false, updated: Date.now() })
  }).catch(() => catalogStore.setState({ failed: true })).finally(() => { loading = undefined })
  return loading
}
