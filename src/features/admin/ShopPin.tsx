import { useEffect, useRef, useState } from 'react'
import type { Map as LeafletMap, Marker } from 'leaflet'

export function ShopPin({lat,lng}:{lat:number|null;lng:number|null}){
  const [point,setPoint]=useState({lat:lat?.toString()??'',lng:lng?.toString()??''})
  const [failed,fail]=useState(false)
  const root=useRef<HTMLDivElement>(null)
  const map=useRef<LeafletMap|null>(null)
  const marker=useRef<Marker|null>(null)
  const [ready,start]=useState(false)
  useEffect(()=>{
    let active=true
    Promise.all([import('leaflet'),import('leaflet/dist/leaflet.css')]).then(([L])=>{
      if(!active||!root.current) return
      const view=L.map(root.current,{scrollWheelZoom:false,zoomControl:false})
      map.current=view
      if(lat!==null && lng!==null) view.setView([lat,lng],16)
      else view.setView([-2,118],4)
      L.control.zoom({zoomInTitle:'Perbesar peta',zoomOutTitle:'Perkecil peta'}).addTo(view)
      view.attributionControl.setPrefix(false)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
        attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>',
        maxZoom:19,keepBuffer:1,updateWhenIdle:true
      }).on('tileerror',()=>{if(active)fail(true)}).addTo(view)
      const pin=L.marker(view.getCenter(),{title:'Geser pin warung',draggable:true,
        icon:L.divIcon({className:'owner-pin',html:'Warung',iconSize:[82,46],iconAnchor:[41,53]})})
      marker.current=pin
      function pick(p:{lat:number;lng:number}) {
        setPoint({lat:p.lat.toFixed(6),lng:p.lng.toFixed(6)})
      }
      view.on('click',e=>pick(e.latlng.wrap()))
      pin.on('dragend',()=>pick(pin.getLatLng().wrap()))
      start(true)
    }).catch(()=>{if(active)fail(true)})
    return ()=>{active=false; map.current?.remove();map.current=null;marker.current=null}
  },[lat,lng])
  useEffect(()=>{
    const view=map.current
    const pin=marker.current
    if(!ready||!view||!pin) return
    const a=Number(point.lat),b=Number(point.lng)
    if(!point.lat||!point.lng||Math.abs(a)>90||Math.abs(b)>180){pin.remove();return}
    pin.setLatLng([a,b]).addTo(view)
    if(!view.getBounds().contains([a,b])) view.panTo([a,b],{animate:false})
  },[point,ready])
  return <>
    <div ref={root} className="location-map" role="region" aria-label="Peta lokasi warung"/>
    <p className="owner-sub">{failed?'Sebagian peta gagal dimuat. Periksa koordinat secara manual.':'Ketuk peta atau geser pin. Perubahan berlaku setelah disimpan.'}</p>
    <button type="button" className="owner-link" disabled={!ready} onClick={()=>{
      const center=map.current?.getCenter().wrap()
      if(center) setPoint({lat:center.lat.toFixed(6),lng:center.lng.toFixed(6)})
    }}>Pilih tengah peta</button>
    <div className="owner-pair">
      <label>Lintang<input name="lat" type="number" step="0.000001" min="-90" max="90" value={point.lat} onChange={e=>setPoint({...point,lat:e.target.value})}/></label>
      <label>Bujur<input name="lng" type="number" step="0.000001" min="-180" max="180" value={point.lng} onChange={e=>setPoint({...point,lng:e.target.value})}/></label>
    </div>
  </>
}
