import { formatTimeWib } from '@/lib/format'
import { useCatalog } from '../catalog/useCatalog'

export function ShopStatus() {
  const {shop} = useCatalog()
  const open = shop.open
  return (
    <p role="status" className="flex items-center gap-2 text-sm font-medium sm:text-base">
      <strong className="shop-state" data-open={open}>{open ? 'Buka' : 'Tutup'}</strong>
      <span aria-hidden="true">·</span>
      <span>{shop.pause_until ? 'Jeda hingga '+formatTimeWib(new Date(shop.pause_until))+(shop.pause_reason?' · '+shop.pause_reason:'') :
        shop.today==='off' ? open?'Buka manual':'Libur hari ini' :
        (open?'':'Jadwal ')+(shop.today?.replace('-','–').replaceAll(':','.')??shop.opens+'–'+shop.closes)+' WIB'}
        {open && shop.busy && ' · Sedang ramai'}</span>
    </p>
  )
}
