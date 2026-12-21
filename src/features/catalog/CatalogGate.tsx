import { useEffect } from 'react'
import { useLocation, Outlet } from 'react-router'
import { PageState } from '@/components/PageState'
import { catalogStore, refreshCatalog } from './useCatalog'

export function CatalogGate() {
  const {pathname}=useLocation()
  const {data, failed} = catalogStore()
  useEffect(() => {
    function check() {
      if (!document.hidden && Date.now() - catalogStore.getState().updated > 30000) void refreshCatalog()
    }
    check()
    const timer = window.setInterval(() => {
      if (!catalogStore.getState().failed) check()
    }, 45000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', check)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('online', check)
    }
  }, [])
  if (!data) return failed ? <PageState status="error" onRetry={refreshCatalog} /> : pathname==='/' ?
    <div className="shop-hero catalog-cover" role="status"><div className="hero-photo"><img src="/images/sampul.jpg" fetchPriority="high" alt=""/></div><div className="shop-intro"><p>Menyiapkan menu…</p></div></div> : <PageState status="loading" />
  return <>
    {failed && <p role="alert" className="bg-muted px-4 text-center">Menu gagal diperbarui. <button className="text-action" onClick={refreshCatalog}>Coba lagi</button></p>}
    <Outlet />
  </>
}
