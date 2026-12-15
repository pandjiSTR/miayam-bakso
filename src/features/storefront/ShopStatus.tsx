import { useCatalog } from '../catalog/useCatalog'

export function ShopStatus() {
  const {shop} = useCatalog()
  const open = shop.open
  return (
    <p role="status" className="flex items-center gap-2 text-sm font-medium sm:text-base">
      <span className={`size-2.5 rounded-full ${open ? 'bg-green-600' : 'bg-primary'}`} />
      <strong>{open ? 'Buka' : 'Tutup'}</strong>
      <span aria-hidden="true">·</span>
      {shop.opens}–{shop.closes} WIB
    </p>
  )
}
