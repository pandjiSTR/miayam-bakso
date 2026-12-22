import { lazy, Suspense, useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router'
import { ArrowLeft, ChartNoAxesCombined, ChevronRight, ClipboardList, Eye, EyeOff, ReceiptText, Settings2, Soup } from 'lucide-react'
import { ShopLogo } from '../catalog/ShopLogo'
import { brand } from '../catalog/catalog'
import { catalogStore, refreshCatalog } from '../catalog/useCatalog'
import { NotFound, PageState } from '@/components/PageState'
import { Button } from '@/components/ui/button'
import { admin, client } from './client'
import { queueSchema, settingsSchema, type Settings } from './model'
import { useRemote } from './useRemote'
import { Retry } from './shared'
import { Alerts, Inbox, useThreads } from './Inbox'
import { Orders } from './Orders'
import { ProductsPage } from './Products'
import { SettingsPage } from './Settings'
import './admin.css'

import { createRegister } from './register'

const Recovery=lazy(()=>import('./Recovery'))
const Pos=lazy(()=>import('./Pos'))
const Reviews=lazy(()=>import('./Reviews'))
const Overview=lazy(()=>import('./Overview'))
const links = [
  ['overview','Ringkasan',ChartNoAxesCombined],['orders','Pesanan',ClipboardList],
  ['pos','Kasir',ReceiptText],['products','Produk',Soup],['settings','Pengaturan',Settings2],
] as const

function Login({denied}:{denied:boolean}) {
  const shop = catalogStore(state => state.data?.shop)
  useEffect(() => {
    if (Date.now() - catalogStore.getState().updated > 30000) void refreshCatalog()
  }, [])
  const [show,setShow]=useState(false)
  const [waiting,setWaiting]=useState(false)
  const [error,setError]=useState('')
  return <div className="owner owner-login">
    <section>
      <title>Masuk pemilik · Mie Ayam Bakso Pak Dodo</title>
      <span className="owner-logo"><ShopLogo path={shop?.logo_path ?? null} /></span>
      <p className="eyebrow" translate="no">{shop?.name ?? brand}</p>
      <h1>Masuk pemilik</h1>
      <form className="owner-form" onSubmit={async e=>{
        e.preventDefault()
        if (!client || waiting) return
        const values=new FormData(e.currentTarget)
        setWaiting(true)
        setError('')
        try {
          const {error}=await client.auth.signInWithPassword({
            email:String(values.get('email')).trim(),password:String(values.get('password')),
          })
          if (error) setError(error.status===400 ? 'Email atau kata sandi tidak sesuai.' : 'Tidak dapat masuk. Periksa koneksi dan coba lagi.')
        } catch {setError('Tidak dapat masuk. Periksa koneksi dan coba lagi.')}
        finally {setWaiting(false)}
      }}>
        <label>Email<input name="email" type="email" autoComplete="username" required placeholder="Email pemilik"/></label>
        <label>Kata sandi<span className="password-wrap">
          <input name="password" type={show?'text':'password'} required autoComplete="current-password"/>
          <button type="button" className="owner-icon" onClick={()=>setShow(!show)}
            aria-label={show?'Sembunyikan kata sandi':'Tampilkan kata sandi'}>{show?<EyeOff/>:<Eye/>}</button>
        </span></label>
        {!client && <p role="alert">Konfigurasi Supabase belum tersedia. Periksa pengaturan proyek.</p>}
        {(error || denied) && <p role="alert" className="owner-alert">{error || 'Akses pemilik tidak tersedia. Masuk kembali.'}</p>}
        <Button disabled={waiting || !client} type="submit">{waiting?'Memeriksa…':'Masuk'}</Button>
      </form>
      <Link className="owner-link mt-5 block" to="/admin/lupa">Lupa kata sandi?</Link><br/>
      <Link className="owner-link mt-5" to="/"><ArrowLeft size={18}/>Kembali ke warung</Link>
    </section>
    <div className="login-photo" aria-hidden="true"/>
  </div>
}

function useEvents(dirty:Set<string>) {
  const [connection,setConnection]=useState('Menghubungkan')
  const [version,bump]=useState(0)
  const [attempt,reconnect]=useState(0)
  useEffect(()=>{
    const db=client
    if (!db) return
    let active=true
    let timer=0
    function update() {
      window.clearTimeout(timer)
      timer=window.setTimeout(()=>{if(active)bump(n=>n+1)},150)
    }
    const channel=db.channel('pesanan-'+crypto.randomUUID())
      .on('postgres_changes',{schema:'private',table:'order_events',event:'INSERT'},event=>{dirty.add(typeof event.new.order_id==='string'?event.new.order_id:'*');update()})
      .subscribe(status=>{
        if (!active) return
        const connected=status==='SUBSCRIBED'
        setConnection(connected?'Tersambung':'Terputus')
        if (connected) {dirty.add('*');update()}
      })
    function offline(){setConnection('Terputus')}
    function online(){reconnect(n=>n+1)}
    window.addEventListener('offline',offline)
    window.addEventListener('online',online)
    return ()=>{
      active=false
      window.clearTimeout(timer)
      window.removeEventListener('offline',offline)
      window.removeEventListener('online',online)
      void db.removeChannel(channel)
    }
  },[attempt,dirty])
  return {version,connection,retry:()=>reconnect(n=>n+1),refresh:()=>{dirty.add('*');bump(n=>n+1)}}
}

function Workspace({initial,logout,owner}:{initial:Settings;logout:()=>void;owner:string}) {
  const [session]=useState(()=>createRegister(owner))
  const {pathname,search}=useLocation()
  useEffect(()=>{window.scrollTo(0,0)},[pathname])
  const [settings,setSettings]=useState(initial)
  const [dirty]=useState(()=>new Set<string>())
  const {connection,version,retry,refresh}=useEvents(dirty)
  const queue=useRemote(async signal=>queueSchema.parse(await admin('list_orders',{tab:'active'},signal)),version)
  const threads=useThreads(queue.data,dirty)
  const fresh=queue.data?.filter(o=>o.status==='new').length ?? 0
  const [syncError,setSyncError]=useState(false)
  useEffect(()=>{
    let active=true
    async function sync() {
      if (document.hidden) return
      try {
        const result=settingsSchema.parse(await admin('save_settings',{action:'read'}))
        if(active){setSettings(result);setSyncError(false)}
      }catch{if(active)setSyncError(true)}
    }
    const timer=window.setInterval(sync,60000)
    document.addEventListener('visibilitychange',sync)
    return ()=>{
      active=false
      clearInterval(timer)
      document.removeEventListener('visibilitychange',sync)
    }
  },[])
  const opened=settings.store.open
  return <div className="owner owner-shell">
    <nav aria-label="Navigasi pemilik">
      <div className="owner-brand">
        <span className="owner-logo"><ShopLogo path={settings.store.logo_path} /></span>
        <strong translate="no">{settings.store.name}</strong>
      </div>
      {links.map(([path,label,Icon])=>
        <NavLink key={path} to={'/admin/'+path}>
          <span><Icon size={22}/></span>{label}
          {path==='orders' && fresh>0 && <b aria-label={fresh+' pesanan baru'}>{fresh}</b>}
        </NavLink>)}
    </nav>
    <div className="owner-content">
      <header className="owner-bar">
        <Link to="/admin/settings#layanan" className="owner-link" aria-label={opened?'Toko buka, atur layanan':'Toko tutup, atur layanan'}>
          <i data-on={opened}/>{opened?'Toko buka':'Toko tutup'}<ChevronRight size={17}/>
        </Link>
        <Link to="/admin/orders?filter=new" className="owner-count" data-empty={fresh===0} aria-live="polite" aria-atomic="true">
          <span>{fresh}<span className="sr-only"> pesanan</span> baru</span>
        </Link>
        <Alerts version={version} connection={connection} refresh={refresh} orders={queue.data} threads={threads}/>
        <div role="status" className="owner-connection">
          {connection==='Terputus' ? <button onClick={retry}>Terputus · Coba lagi</button> : connection}
        </div>
      </header>
      {syncError && <p className="owner-alert">Pengaturan toko belum diperbarui.</p>}
      {queue.error && <Retry error={queue.error} retry={queue.refresh}/>}
      <Routes>
        <Route index element={<Navigate replace to={opened || settings.active>0?'orders':'overview'}/>}/>
        <Route path="chat" element={<Inbox key={search} orders={queue.data} threads={threads} version={version} refresh={refresh}/>}/>
        <Route path="orders" element={<Orders key={search} filter={new URLSearchParams(search).get('filter')} threads={threads} failed={Boolean(queue.error)} active={queue.data} version={version} refresh={refresh}/>}/>
        <Route path="products" element={<ProductsPage/>}/>
        <Route path="settings" element={<SettingsPage settings={settings} update={setSettings} logout={logout}/>}/>
        <Route path="pos" element={<Suspense fallback={<p role="status">Memuat kasir…</p>}><Pos session={session} refresh={refresh} version={version}/></Suspense>}/>
        <Route path="reviews" element={<Suspense fallback={<p>Memuat ulasan…</p>}><Reviews version={version}/></Suspense>}/>
        <Route path="overview" element={<Suspense fallback={<p role="status">Memuat ringkasan…</p>}><Overview version={version} active={queue.data}/></Suspense>}/>
        <Route path="*" element={<NotFound/>}/>
      </Routes>
    </div>
  </div>
}

function Access({logout,owner}:{logout:()=>void;owner:string}) {
  const {data,error,refresh}=useRemote(async signal=>settingsSchema.parse(await admin('save_settings',{action:'read'},signal)))
  if (error) return <div className="owner p-6"><Retry error={error} retry={refresh}/><Button onClick={logout}>Keluar</Button></div>
  if (!data) return <PageState status="loading"/>
  return <Workspace owner={owner} initial={data} logout={logout}/>
}

export default function AdminRoutes() {
  const {pathname}=useLocation()
  const [identity,setIdentity]=useState<string|null|undefined>(client?undefined:null)
  const [denied,setDenied]=useState(false)
  function logout() {
    setIdentity(null)
    void client?.auth.signOut({scope:'local'})
  }
  useEffect(()=>{
    const db=client
    if (!db) return
    let expiry=0
    function reject(){setDenied(true);logout()}
    const {data}=db.auth.onAuthStateChange((_event,session)=>{
      clearTimeout(expiry)
      setIdentity(session?.user.id ?? null)
      if(session){
        setDenied(false)
        if(session.expires_at) expiry=window.setTimeout(reject,Math.max(0,session.expires_at*1000-Date.now()))
      }
    })
    window.addEventListener('owner-denied',reject)
    return ()=>{
      clearTimeout(expiry)
      data.subscription.unsubscribe()
      window.removeEventListener('owner-denied',reject)
    }
  },[])
  if (pathname==='/admin/lupa' || pathname==='/admin/pulihkan') return <Recovery key={pathname} reset={pathname==='/admin/pulihkan'}/>
  if (identity===undefined) return <PageState status="loading"/>
  if (!identity) return pathname==='/admin'?<Login denied={denied}/>:<Navigate replace to="/admin"/>
  return <Access key={identity} owner={identity} logout={logout}/>
}
