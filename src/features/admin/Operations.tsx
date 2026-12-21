import { useState } from 'react'
import { z } from 'zod'
import { formatDateWib, formatTimeWib } from '@/lib/format'
import { admin } from './client'
import type { Settings } from './model'
import { useRemote } from './useRemote'
import { Retry } from './shared'

type Store=Settings['store']
type Hours=Record<string,string>
const days=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu','Minggu']

export function CalendarFields({store,hours,change}:{store:Store;hours:Hours;change:(h:Hours)=>void}){
  const [date,setDate]=useState('')
  const standard=store.opens_at.slice(0,5)+'-'+store.closes_at.slice(0,5)
  function set(key:string,value:string){
    const next={...hours}
    if(value) next[key]=value
    else delete next[key]
    change(next)
  }
  function row(key:string,name:string){
    const slot=hours[key]
    const custom=slot && slot!=='off'
    const [from,to]=(custom?slot:standard).split('-')
    return <section key={key} className="hours-row">
      <label>{name}<select aria-label={'Jadwal '+name} value={!slot?'':custom?'custom':'off'}
        onChange={e=>set(key,e.target.value==='custom'?standard:e.target.value)}>
        <option value="">{key.length===1?'Standar':'Hapus pengecualian'}</option>
        <option value="custom">Jam khusus</option><option value="off">Libur</option>
      </select></label>
      {custom && <div className="owner-pair">
        <label>Buka<input type="time" required value={from} onChange={e=>set(key,e.target.value+'-'+to)}/></label>
        <label>Tutup<input type="time" required value={to} onChange={e=>set(key,from+'-'+e.target.value)}/></label>
      </div>}
      {custom && from && to && from>=to && <p className="owner-alert">Jam tutup harus setelah jam buka.</p>}
    </section>
  }
  return <>
    <p className="owner-note">Jam standar {standard} WIB. {store.mode!=='scheduled'?'Pilih Ikuti jadwal di Operasional agar jadwal berlaku.':''}</p>
    {days.map((name,i)=>row(String(i+1),name))}
    <h3>Tanggal khusus</h3><p className="owner-sub">Menggantikan jadwal mingguan, termasuk saat libur.</p>
    {Object.keys(hours).filter(k=>k.length>1).sort().map(k=>row(k,k))}
    <label>Pilih tanggal<input type="date" value={date} onChange={e=>setDate(e.target.value)}/></label>
    <button className="owner-link" disabled={!date||!!hours[date]} type="button" onClick={()=>{set(date,'off');setDate('')}}>Tambah tanggal khusus</button>
  </>
}

export function PauseFields({store}:{store:Store}){
  const [duration,select]=useState('30')
  const until=store.pause_until && new Date(store.pause_until)
  const paused=until && until>new Date()
  return <>
    {paused && <p className="owner-note">Jeda aktif hingga {formatDateWib(until)} · {formatTimeWib(until)}. {store.pause_reason}</p>}
    <p>Setelah jeda, toko kembali mengikuti pengaturan operasional. Kasir dan pesanan masuk tetap dapat dilayani.</p>
    {store.mode==='closed' && <p className="owner-note">Tutup manual masih aktif. Ubah di Operasional untuk membuka kembali.</p>}
    <label>Durasi jeda<select name="duration" value={duration} onChange={e=>select(e.target.value)}>
      <option value="30">30 menit</option><option value="60">1 jam</option>
      <option value="time">Sampai jam tertentu</option><option value="end">Sampai akhir hari</option>
      {paused && <option value="resume">Akhiri jeda sekarang</option>}
    </select></label>
    {duration==='time' && <label>Berakhir hari ini (WIB)<input required type="time" name="until"/></label>}
    {duration!=='resume' && <label>Alasan untuk pelanggan (opsional)<input name="reason" maxLength={90} placeholder="Contoh, sedang istirahat"/></label>}
  </>
}

const log=z.array(z.object({at:z.iso.datetime({offset:true}),summary:z.string()}))
export function Activity(){
  const {data,error,refresh}=useRemote(async signal=>log.parse(await admin('save_settings',{action:'activity'},signal)))
  if(error)return <Retry error={error} retry={refresh}/>
  if(!data)return <p role="status">Memuat aktivitas…</p>
  return <section><p className="owner-sub">Maksimal 100 aktivitas terbaru · WIB</p>
    {!data.length && <p>Belum ada aktivitas.</p>}
    <ol className="divide-y">{data.map((entry,i)=><li key={i} className="py-3"><strong>{entry.summary}</strong>
      <p className="owner-sub">{formatDateWib(new Date(entry.at))} · {formatTimeWib(new Date(entry.at))}</p></li>)}</ol>
  </section>
}
