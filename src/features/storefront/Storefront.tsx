import logo from '../../../asset/logo/logo.png'
import { endpoint } from '@/lib/warung'
import { ArrowDown } from 'lucide-react'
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
            <img className="brand-logo" src={shop.logo_path ? endpoint + '/storage/v1/object/public/product-photos/' + shop.logo_path : logo}
              onError={e => { if (e.currentTarget.getAttribute('src') !== logo) e.currentTarget.src = logo }} width="1254" height="1254" alt="" />
          </div>
          <span className="absolute right-3 bottom-3 rounded-full bg-black/55 px-2.5 py-1 text-[11px] text-white">
            Foto ilustrasi
          </span>
        </div>
        <div className="shop-intro">
          <ShopStatus />
          <h1 translate="no">{shop.name === 'Mie Ayam Bakso Pak Dodo' ? <>Mie Ayam Bakso <br />Pak Dodo</> : shop.name}</h1>
          <p className="text-muted-foreground">
            {shop.delivery
              ? `Makan di tempat, ambil sendiri, atau kami antar hingga ${distanceText(shop.radius)}.`
              : 'Makan di tempat atau ambil sendiri di warung.'}
          </p>
          {shop.eta_minutes && <p className="hint">Perkiraan waktu persiapan {shop.eta_minutes} menit.</p>}
          <Link to="/#menu" className={buttonVariants()}>
            Lihat Menu <ArrowDown strokeWidth={2.5} />
          </Link>
        </div>
      </header>
      <Menu />
    </div>
  )
}
