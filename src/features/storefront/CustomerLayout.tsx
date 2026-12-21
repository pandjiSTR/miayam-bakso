import { useLayoutEffect } from 'react'
import { ClipboardList, House, Info, ShoppingBag } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigationType } from 'react-router'
import { useWebCart } from '@/features/cart/webCart'
import { linePrice } from '@/features/cart/line'
import { formatRupiah } from '@/lib/format'

const links = [
  { to: '/', label: 'Beranda', Icon: House },
  { to: '/orders', label: 'Pesanan', Icon: ClipboardList },
  { to: '/info', label: 'Info Toko', Icon: Info },
]

export function CustomerLayout() {
  const lines = useWebCart((state) => state.lines)
  const { pathname, hash, key } = useLocation()
  const navigation = useNavigationType()
  const count = lines.reduce((sum, line) => sum + line.qty, 0)
  const subtotal = lines.reduce((sum, line) => sum + linePrice(line), 0)

  useLayoutEffect(() => {
    if (pathname === '/' && hash === '#menu') {
      const menu = document.getElementById('menu')
      menu?.querySelector<HTMLButtonElement>('.services button[aria-pressed="true"]')
        ?.focus({ preventScroll: true })
      menu?.scrollIntoView({
        behavior: navigation === 'POP' || window.matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 'instant' : 'smooth',
      })
    } else if (navigation !== 'POP') {
      window.scrollTo(0, 0)
    }
  }, [pathname, hash, key, navigation])

  return (
    <div className="customer" data-cart={count > 0}>
      <Outlet />
      <div className="customer-dock">
        <div aria-live="polite">
          {count > 0 && (
            <Link to="/cart" className="cart-link">
              <ShoppingBag key={count} size={21} />
              <span>Keranjang · {count} item</span>
              <span className="ml-auto tabular-nums">{formatRupiah(subtotal)}</span>
            </Link>
          )}
        </div>
        <nav aria-label="Navigasi utama">
          <div className="mx-auto flex max-w-2xl">
            {links.map(({ to, label, Icon }) => (
              <NavLink
                end key={to} to={to}
                className="flex min-h-16 flex-1 flex-col items-center justify-center gap-1 text-xs font-semibold hover:text-primary aria-[current=page]:text-primary sm:text-sm"
              >
                <Icon size={23} strokeWidth={1.9} />{label}
              </NavLink>
            ))}
          </div>
        </nav>
      </div>
    </div>
  )
}
