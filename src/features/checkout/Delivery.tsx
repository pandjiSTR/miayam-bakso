import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LocateFixed, MapPinned, MapPin } from 'lucide-react'
import { z } from 'zod'
import type { Map as LeafletMap } from 'leaflet'
import { Button } from '@/components/ui/button'
import { api, ApiError, money } from '@/lib/warung'
import { formatRupiah } from '@/lib/format'
import { distanceText, type Pin } from '../cart/estimate'
import { useWebCart } from '../cart/webCart'
import { useCatalog } from '../catalog/useCatalog'

const quoteSchema = z.object({ distance_m: z.number().nonnegative(), delivery_fee: money })
function coordinates(point: Pin) {
  return { lat: Number(point.lat.toFixed(6)), lng: Number(point.lng.toFixed(6)) }
}

function LocationMap({store,onFailure,close,locate,gps}: {store:Pin;onFailure:()=>void;close:()=>void;locate:()=>void;gps:string}) {
  const modal=useRef<HTMLDialogElement>(null)
  const container=useRef<HTMLDivElement>(null)
  const map=useRef<LeafletMap|null>(null)
  const pin=useWebCart(s=>s.destination.pin)
  useLayoutEffect(()=>{
    const el=modal.current
    el?.showModal()
    return ()=>el?.close()
  },[])
  const move = useWebCart(s => s.movePin)
  const [ready, setReady] = useState(false)
  const {lat, lng} = store
  useEffect(() => {
    let cancelled = false
    const timeout = window.setTimeout(onFailure, 18000)
    Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')]).then(([L]) => {
      if (cancelled || !container.current) return
      const current = useWebCart.getState().destination.pin
      const view = L.map(container.current, {zoomControl:false, scrollWheelZoom:false, zoomAnimation:false})
        .setView(current ?? {lat,lng}, 14)
      map.current = view
      view.attributionControl.setPrefix(false)
      L.control.zoom({zoomInTitle:'Perbesar peta',zoomOutTitle:'Perkecil peta'}).addTo(view)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19, keepBuffer: 1, updateWhenIdle: true,
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
      }).on('tileerror', () => { if (!cancelled) onFailure() })
        .on('load', () => { window.clearTimeout(timeout); if (!cancelled) setReady(true) }).addTo(view)
      L.marker({lat,lng}, {
        title:'Warung', keyboard:false,interactive:false,
        icon:L.divIcon({className:'shop-marker',html:'Warung',iconSize:[68,30],iconAnchor:[34,0]}),
      }).addTo(view)
      view.on('movestart',()=>move(null))
      view.on('moveend',()=>move(coordinates(view.getCenter().wrap())))
      view.on('click',e=>view.panTo(e.latlng,{animate:false}))
      if(!current) move({lat,lng})
    }).catch(() => { if (!cancelled) onFailure() })
    return () => {
      cancelled = true
      window.clearTimeout(timeout)
      map.current?.remove()
      map.current = null
    }
  }, [lat,lng,move,onFailure])

  useEffect(() => {
    const view=map.current
    if(pin && ready && view && view.distance(pin,view.getCenter())>0.2) view.panTo(pin,{animate:false})
  },[pin,ready])
  return <dialog ref={modal} aria-label="Pilih tujuan pengantaran" className="wide-map" onCancel={close}>
    <div className="between"><strong>Titik pengantaran</strong><button className="text-action" onClick={close}>Tutup</button></div>
    <div className="pin-frame">
      <div className="location-map" role="region" aria-label="Peta pengantaran" ref={container}/>
      <MapPin size={54} fill="#b90000" color="white" strokeWidth={1.6} aria-hidden="true"/>
    </div>
    <p className="hint">{ready?'Geser peta atau ketuk tujuan hingga pin merah tepat di alamatmu.':'Memuat peta…'}</p>
    <button className="text-action" disabled={!ready || gps==='Mencari lokasi…'} onClick={locate}><LocateFixed size={18}/> Gunakan lokasi saya</button>
    <p className="hint" role="status">{gps}</p>
    {ready && <Quote key={pin?pin.lat+','+pin.lng:'moving'} close={close}/>}
  </dialog>
}

function Quote({close}:{close:()=>void}) {
  const {destination, lines, setDestination, movePin, selectService} = useWebCart()
  const {pin, quote} = destination
  const {shop} = useCatalog()
  const [error,setError] = useState('')
  const items = JSON.stringify(lines.map(l => ({product_id:l.product.id, qty:l.qty})))
  useEffect(() => {
    if (!pin || quote) return
    const controller = new AbortController()
    const {signal} = controller
    const timer = window.setTimeout(async () => {
      setError('')
      try {
        const result = quoteSchema.parse(await api('quote_delivery', {...pin, items:JSON.parse(items)}, undefined, signal))
        if (!signal.aborted && useWebCart.getState().destination.pin === pin) setDestination({quote:{...result,expires:Date.now()+300000}})
      } catch (e) {
        if (signal.aborted) return
        setError(e instanceof ApiError && e.message.includes('jangkauan')
          ? 'Titik ini di luar radius ' + distanceText(shop.radius)
          : e instanceof ApiError ? e.message : 'Ongkir belum bisa dihitung.')
      }
    }, 250)
    return () => { controller.abort(); window.clearTimeout(timer) }
  }, [pin,quote,items,setDestination,shop.radius])

  if (!pin) return null
  if (!quote) return error ? <div role="alert">
    <p className="error-message">{error}</p>
    <div className="flex gap-5">
      <button className="text-action" onClick={() => {setError(''); movePin({...pin})}}>Coba lagi</button>
      <button className="text-action" onClick={() => selectService('pickup')}>Ambil sendiri</button>
    </div>
  </div> : <p role="status">Menghitung ongkir…</p>
  return <>
    <p role="status">Radius {distanceText(quote.distance_m)} · Ongkir {formatRupiah(quote.delivery_fee)}</p>
    <p className="hint">Berdasarkan jarak garis lurus.</p>
    <Button className="mt-3 w-full" onClick={() => {setDestination({confirmed:true});close()}}>Gunakan lokasi ini</Button>
  </>
}

function mapFailure() {
  useWebCart.getState().setDestination({failed:true})
}

export function Delivery({addressError:message,attempted}: {addressError:string;attempted:boolean}) {
  const [show,open]=useState(false)
  const [touched,touch]=useState(false)
  const addressError=attempted || touched?message:''
  const {destination, setDestination, movePin, selectService} = useWebCart()
  const {pin,confirmed,quote,address,landmark,failed} = destination
  const {shop} = useCatalog()
  const [gps,setGps] = useState('')
  const generation = useRef(0)
  useEffect(() => () => { generation.current++ }, [pin,confirmed,failed])
  useEffect(() => {
    if (!quote) return
    function expire() {
      if (quote && quote.expires <= Date.now()) setDestination({quote:null,confirmed:false})
    }
    const timer = window.setTimeout(expire, Math.max(0,quote.expires - Date.now())+1)
    document.addEventListener('visibilitychange',expire)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange',expire)
    }
  }, [quote,setDestination])
  function locate() {
    const id = ++generation.current
    setGps('Mencari lokasi…')
    function denied() {
      if (id === generation.current) setGps('Lokasi tidak tersedia. Pilih titik secara manual di peta.')
    }
    if (!navigator.geolocation) return denied()
    navigator.geolocation.getCurrentPosition(({coords}) => {
      if (id !== generation.current) return
      setGps('')
      movePin(coordinates({lat:coords.latitude,lng:coords.longitude}))
    },denied,{timeout:10000})
  }
  function launch(){
    setGps('')
    setDestination({confirmed:false,quote:null,failed:false})
    open(true)
  }
  return (
    <section className="order-section">
      <h2 data-done={confirmed && !message}>Tujuan pengantaran</h2>
      {confirmed && quote ? <>
        <p className="mt-3">Radius {distanceText(quote.distance_m)} · Ongkir {formatRupiah(quote.delivery_fee)}</p>
        <button className="text-action" onClick={launch}>Ubah titik</button>
      </> : failed ? <div className="notice" role="alert">
        <p>Peta tidak dapat dimuat. Periksa koneksi atau pilih ambil sendiri.</p>
        <div className="flex gap-5">
          <button className="text-action" onClick={launch}>Coba lagi</button>
          <button className="text-action" onClick={() => selectService('pickup')}>Ambil sendiri</button>
        </div>
      </div> : <div><button className="text-action map-choice" onClick={launch}><MapPinned size={18}/> Pilih di peta</button>
        <p className="hint">Tentukan titik untuk menghitung ongkir.</p></div>}
      {show && !failed && shop.pin && <LocationMap store={shop.pin} onFailure={mapFailure} gps={gps} locate={locate} close={()=>{generation.current++;open(false)}}/>}
      <label className="field">Alamat lengkap
        <textarea name="alamat" rows={2} maxLength={500} placeholder="Nama jalan dan nomor rumah" autoComplete="off" required
          value={address} onBlur={()=>touch(true)} onChange={e => setDestination({ address: e.target.value })}
          aria-invalid={Boolean(addressError)} aria-describedby="alamat-error" />
      </label>
      <p id="alamat-error" className="error-message">{addressError}</p>
      <label className="field">Patokan (opsional)
        <input value={landmark} autoComplete="off" placeholder="Contoh, dekat taman" maxLength={250}
          onChange={e => setDestination({ landmark: e.target.value })} />
      </label>
    </section>
  )
}
