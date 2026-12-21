import { ShopLogo } from '../catalog/ShopLogo'
import { ArrowDown, Clock3 } from 'lucide-react'
import { Link } from 'react-router'
import { buttonVariants } from '@/components/ui/button'
import { useCatalog } from '../catalog/useCatalog'
import { distanceText } from '../cart/estimate'
import { ShopStatus } from './ShopStatus'
import { Menu } from './Menu'

export function Storefront() {
  const {shop} = useCatalog()
  return (
    <div className="storefront">
      <title>{shop.name}</title>
      <header className="shop-hero">
        <div className="hero-photo">
          <img src="/images/sampul.jpg" width="1536" height="1024" fetchPriority="high" alt="Mi ayam bakso dengan sawi dan bawang goreng" />
          <div className="shop-logo">
            <ShopLogo path={shop.logo_path} />
          </div>
          <span className="absolute right-4 top-5 rounded-full bg-black/55 px-2.5 py-1 text-[11px] text-white">
            Foto ilustrasi
          </span>
        </div>
        <div className="shop-intro">
          <ShopStatus />
          <h1 translate="no">{shop.name === 'Mie Ayam Bakso Pak Dodo' ? <>Mie Ayam Bakso <br /><em>Pak Dodo</em></> : shop.name}</h1>
          <p className="hero-caption">
            {shop.delivery
              ? `Makan di tempat, ambil sendiri, atau kami antar hingga ${distanceText(shop.radius)}.`
              : 'Makan di tempat atau ambil sendiri di warung.'}
          </p>
          {!shop.open && <p className="hero-time"><Clock3 size={17}/>Menu bisa dipilih sekarang. Pesan saat warung buka.</p>}
          {shop.open && shop.eta_minutes && <p className="hero-time"><Clock3 size={16}/> Siap dalam sekitar {shop.eta_minutes} menit</p>}
          <Link to="/#menu" className={buttonVariants()}>
            Lihat Menu <ArrowDown strokeWidth={2.5} />
          </Link>
        </div>
      </header>
      <Menu />
    </div>
  )
}
