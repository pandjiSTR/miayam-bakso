import { useCatalog } from '../catalog/useCatalog'

export function ShopStatus() {
  const {shop} = useCatalog()
  const open = shop.open
  return (
    <p role="status" className="flex items-center gap-2 text-sm font-medium sm:text-base">
      <strong className="shop-state" data-open={open}>{open ? 'Buka' : 'Tutup'}</strong>
      <span aria-hidden="true">·</span>
      <span>{!open && 'Jadwal '}{shop.opens}–{shop.closes} WIB</span>
    </p>
  )
}
