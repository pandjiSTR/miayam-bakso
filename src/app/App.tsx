import { Component, lazy, Suspense, type ReactNode } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import { Feedback } from '@/components/Feedback'
import { NotFound, PageState } from '@/components/PageState'
import { CatalogGate } from '@/features/catalog/CatalogGate'
import { Storefront } from '@/features/storefront/Storefront'
import { ShopInfo } from '@/features/storefront/ShopInfo'
import { CustomerLayout } from '@/features/storefront/CustomerLayout'
import '@/features/storefront/storefront.css'
import { OrderStatus } from '@/features/orders/OrderStatus'
import { Orders } from '@/features/orders/Orders'
import { Cart } from '@/features/cart/Cart'
import { Checkout } from '@/features/checkout/Checkout'
import '@/features/cart/orders.css'

const AdminRoutes = lazy(() => import('@/features/admin/AdminRoutes'))

class PageBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (this.state.failed) {
      return <PageState status="error" onRetry={() => window.location.reload()} />
    }
    return this.props.children
  }
}

export function App() {
  const { pathname, key } = useLocation()

  return (
    <main className="min-h-dvh">
      <Feedback/>
      <PageBoundary key={pathname.startsWith('/admin/') || pathname === '/admin' ? 'admin' : pathname}>
        <Suspense fallback={<PageState status="loading" />}>
          <Routes>
            <Route element={<CatalogGate />}>
              <Route element={<CustomerLayout />}>
                <Route path="/" element={<Storefront />} />
                <Route path="/info" element={<ShopInfo />} />
              </Route>
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
            </Route>
            <Route element={<CustomerLayout />}>
              <Route path="/orders" element={<Orders />} />
            </Route>
            <Route path="/order/:reference" element={<OrderStatus key={key} />} />
            <Route path="/admin/*" element={<AdminRoutes />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </PageBoundary>
    </main>
  )
}
