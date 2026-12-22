import { useCatalog } from '../catalog/useCatalog'
import { Utensils, Bike, ShoppingBag } from 'lucide-react'
import { formatRupiah } from '@/lib/format'
import { distanceText, serviceNames } from './estimate'
import { useWebCart } from './webCart'
import { useState } from 'react'
import { WrapDialog } from './Packaging'
import type { Service } from './line'

const icons = {dine_in: Utensils, pickup: ShoppingBag, delivery: Bike}

export function ServicePicker() {
  const {shop,rates} = useCatalog()
  const service = useWebCart((s) => s.service)
  const select = useWebCart((s) => s.selectService)
  const lines = useWebCart(s=>s.lines)
  const [target,setTarget]=useState<Service>()
  const meals=lines.filter(l=>l.product.kind==='food')
  return (
    <>
      <div className="services" role="group" aria-label="Layanan">
        {(['dine_in', 'pickup', 'delivery'] as const).map((value) => {
          const Icon = icons[value]
          return (
            <button
              key={value} type="button" aria-pressed={service === value}
              disabled={value === 'delivery' && !shop.delivery} onClick={() => {
                if(service==='dine_in' && value!=='dine_in' && meals.length) setTarget(value)
                else select(value)
              }}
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
      {target && meals[0] && <WrapDialog qty={meals.reduce((n,l)=>n+l.qty,0)} fee={meals[0].product.paperBowlFee}
        close={()=>setTarget(undefined)} apply={choice=>{select(target,choice);setTarget(undefined)}}/>}
    </>
  )
}
