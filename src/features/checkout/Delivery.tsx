import { useEffect, useRef, useState } from 'react'
import { LocateFixed, MapPinned } from 'lucide-react'
import { z } from 'zod'
import type { Map as LeafletMap, Marker } from 'leaflet'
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

function LocationMap({store, onFailure}: {store: Pin; onFailure: () => void}) {
  const [wide,expand]=useState(false)
  const container = useRef<HTMLDivElement>(null)
  const map = useRef<LeafletMap | null>(null)
  const marker = useRef<Marker | null>(null)
  const pin = useWebCart(s => s.destination.pin)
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
      const point = L.marker(current ?? {lat,lng}, {
        title:'Geser pin tujuan',draggable:true,
        zIndexOffset:1000,
        icon:L.divIcon({className:'target-marker',iconSize:[52,60],iconAnchor:[26,57],
          html:'<svg viewBox="0 0 52 60" aria-hidden="true"><path d="M26 57C22 51 5 37 5 23a21 21 0 1 1 42 0c0 14-17 28-21 34Z" fill="#b90000" stroke="white" stroke-width="3"/><circle cx="26" cy="23" r="9" fill="white"/></svg>'}),
      })
      marker.current = point
      if (current) point.addTo(view)
      view.on('click', event => move(coordinates(event.latlng)))
      point.on('dragstart', () => move(null))
      point.on('dragend', () => move(coordinates(point.getLatLng())))
    }).catch(() => { if (!cancelled) onFailure() })
    return () => {
      cancelled = true
      window.clearTimeout(timeout)
      map.current?.remove()
      map.current = null
      marker.current = null
    }
  }, [lat,lng,move,onFailure])

  useEffect(() => {
    if (pin && ready && map.current && marker.current) {
      marker.current.setLatLng(pin).addTo(map.current)
      const view = map.current
      if (view.distance(pin, {lat, lng}) > 1800) {
        view.fitBounds([[lat,lng],[pin.lat,pin.lng]], {padding:[42,54],maxZoom:14,animate:false})
      } else view.panTo(pin,{animate:false})
    }
  }, [pin,ready,lat,lng])
  useEffect(()=>{
    map.current?.invalidateSize()
    if(!wide)return
    function close(e:KeyboardEvent){if(e.key==='Escape') expand(false)}
    window.addEventListener('keydown',close)
    return ()=>window.removeEventListener('keydown',close)
  },[wide])
  return <div className={wide?'map-view wide-map':'map-view'}>
    <button className="text-action" aria-pressed={wide} onClick={()=>expand(!wide)}>{wide?'Kecilkan peta':'Perbesar tampilan peta'}</button>
    <div className="location-map" role="region" aria-label="Peta pengantaran" ref={container} />
    <p className="hint">{ready ? 'Ketuk peta atau geser pin merah ke tujuan. Gunakan tombol panah untuk menggeser peta.' : 'Memuat peta…'}</p>
    <button className="text-action" disabled={!ready} onClick={() => {
      if (map.current) move(coordinates(map.current.getCenter()))
    }}>Pilih tengah peta</button>
    {ready && <Quote />}
  </div>
}

function Quote() {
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
    <Button className="mt-3 w-full" onClick={() => setDestination({confirmed:true})}>Gunakan titik ini</Button>
  </>
}

function mapFailure() {
  useWebCart.getState().setDestination({failed:true})
}

export function Delivery({addressError}: {addressError:string}) {
  const {destination, setDestination, movePin, selectService} = useWebCart()
  const {pin,confirmed,quote,address,landmark,failed} = destination
  const {shop} = useCatalog()
  const [gps,setGps] = useState('')
  const generation = useRef(0)
  useEffect(() => () => { generation.current++ }, [pin,confirmed])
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
  return (
    <section className="order-section">
      <h2>Tujuan pengantaran</h2>
      {confirmed && quote ? <>
        <p className="mt-3">Radius {distanceText(quote.distance_m)} · Ongkir {formatRupiah(quote.delivery_fee)}</p>
        <button className="text-action" onClick={() => setDestination({confirmed:false,quote:null})}>Ubah titik</button>
      </> : failed ? <div className="notice" role="alert">
        <p>Peta tidak dapat dimuat. Periksa koneksi atau pilih ambil sendiri.</p>
        <div className="flex gap-5">
          <button className="text-action" onClick={() => setDestination({failed:false})}>Coba lagi</button>
          <button className="text-action" onClick={() => selectService('pickup')}>Ambil sendiri</button>
        </div>
      </div> : <>
        <div className="flex flex-wrap gap-x-4">
          <button className="text-action map-choice" onClick={locate}><LocateFixed size={18}/> Gunakan lokasi saya</button>
          <button className="text-action" onClick={() => {
            generation.current++
            setGps('')
            document.querySelector<HTMLElement>('.location-map')?.focus()
          }}><MapPinned size={18}/> Pilih di peta</button>
        </div>
        <p className="hint" role="status">{gps}</p>
        {shop.pin && <LocationMap store={shop.pin} onFailure={mapFailure} />}
      </>}
      <label className="field">Alamat lengkap
        <textarea name="alamat" rows={2} maxLength={500} placeholder="Nama jalan dan nomor rumah" autoComplete="off" required
          value={address} onChange={e => setDestination({ address: e.target.value })}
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
