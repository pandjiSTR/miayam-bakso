import { useCatalog } from '../catalog/useCatalog'
import { Check } from 'lucide-react'
import { serviceNames } from './estimate'
import { useWebCart } from './webCart'

export function ServicePicker() {
  const {shop} = useCatalog()
  const service = useWebCart((s) => s.service)
  const select = useWebCart((s) => s.selectService)
  const review = useWebCart((s) => s.reviewPackaging)
  const confirm = useWebCart((s) => s.confirmPackaging)
  return (
    <>
      <div className="services" role="group" aria-label="Layanan">
        {(['dine_in', 'pickup', 'delivery'] as const).map((value) => (
          <button
            key={value} type="button" aria-pressed={service === value}
            disabled={value === 'delivery' && !shop.delivery} onClick={() => select(value)}
          >
            {service === value && <Check className="hidden sm:block" size={18} />}
            <span>{serviceNames[value]}{value === 'delivery' && !shop.delivery &&
              <small className="block text-xs font-medium text-muted-foreground">Tidak tersedia</small>}</span>
          </button>
        ))}
      </div>
      {review && (
        <div role="status" className="mt-3 rounded-lg bg-muted px-4 pt-3 text-sm">
          Kemasan kembali ke plastik gratis. Periksa lagi pilihan kemasan di keranjang.
          <button className="text-action block" onClick={confirm}>Kemasan sudah sesuai</button>
        </div>
      )}
    </>
  )
}
