import { useCatalog } from '../catalog/useCatalog'
import { Utensils, Bike, ShoppingBag } from 'lucide-react'
import { formatRupiah } from '@/lib/format'
import { distanceText, serviceNames } from './estimate'
import { useWebCart } from './webCart'

const icons = {dine_in: Utensils, pickup: ShoppingBag, delivery: Bike}

export function ServicePicker() {
  const {shop,rates} = useCatalog()
  const service = useWebCart((s) => s.service)
  const select = useWebCart((s) => s.selectService)
  const review = useWebCart((s) => s.reviewPackaging)
  const confirm = useWebCart((s) => s.confirmPackaging)
  return (
    <>
      <div className="services" role="group" aria-label="Layanan">
        {(['dine_in', 'pickup', 'delivery'] as const).map((value) => {
          const Icon = icons[value]
          return (
            <button
              key={value} type="button" aria-pressed={service === value}
              disabled={value === 'delivery' && !shop.delivery} onClick={() => select(value)}
            >
              <Icon aria-hidden="true" size={18} />
              <span>{serviceNames[value]}{value === 'delivery' && !shop.delivery &&
                <small className="block text-xs font-medium text-muted-foreground">Tidak tersedia</small>}</span>
            </button>
          )
        })}
      </div>
      {service==='delivery' && shop.delivery && <div className="delivery-terms" role="status">
        <Bike size={21}/><span>Min. {shop.min_food_qty} porsi makanan · <span className="whitespace-nowrap">Maks. {distanceText(shop.radius)}</span><br/>
        Ongkir mulai {formatRupiah(Math.min(...rates.map(rate=>rate.fee)))}</span>
      </div>}
      {review && (
        <div role="status" className="mt-3 rounded-lg bg-muted px-4 pt-3 text-sm">
          <p>Periksa kemasan setiap makanan.</p>
          <button className="text-action block" onClick={confirm}>Kemasan sudah sesuai</button>
        </div>
      )}
    </>
  )
}
