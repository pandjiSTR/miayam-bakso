import { useState } from 'react'
import { z } from 'zod'
import { formatDateWib, formatRupiah as rp } from '@/lib/format'
import { money } from '@/lib/warung'
import { Button } from '@/components/ui/button'
import { admin } from './client'
import { Panel, Retry, useSave } from './shared'
import { useRemote } from './useRemote'

const count=z.int().nonnegative()
const daily=z.object({
  day:z.iso.date(),web:count,pos:count,web_total:money,pos_total:money,
  shipping:money,sales:money,total:money,cash:money,qris:money,transfer:money,
  active:count,cancelled:count,
})

export function DailyClose({close,version}:{close:()=>void;version:number}){
  const {data:d,error,refresh}=useRemote(async signal=>daily.parse(await admin('save_settings',{action:'cash'},signal)),version)
  const [actual,input]=useState('')
  const save=useSave()
  const delta=Number(actual)-(d?.cash??0)
  const valid=Number.isSafeInteger(Number(actual))
  const rows=d?[
    ['Transaksi selesai',String(d.web+d.pos)],
    ['Web · '+d.web+' transaksi',rp(d.web_total)],
    ['Kasir · '+d.pos+' transaksi',rp(d.pos_total)],
    ['Omzet',rp(d.sales)],['Ongkir',rp(d.shipping)],['Total diterima',rp(d.total)],
    ['Tunai / COD',rp(d.cash)],['QRIS',rp(d.qris)],['Transfer',rp(d.transfer)],
    ['Dibatalkan hari ini',String(d.cancelled)],['Masih aktif saat ini',String(d.active)],
    ...(actual && valid?[['Tunai aktual',rp(Number(actual))],['Selisih kas',(delta<0?'Kurang ':delta>0?'Lebih ':'Sesuai · ')+rp(Math.abs(delta))]]:[]),
  ]:[]
  return <Panel title="Rekap tutup kasir" close={close} busy={save.busy}>
    {error?<Retry error={error} retry={refresh}/>:!d?<p role="status">Memuat rekap…</p>:
      <div className="owner-form">
        <div className="owner-row"><strong>{formatDateWib(new Date(d.day))} · WIB</strong><button className="owner-link" onClick={refresh}>Perbarui</button></div>
        <p className="owner-sub">Pesanan selesai dan lunas hari ini. Omzet di luar ongkir. Total diterima termasuk ongkir.</p>
        <dl className="daily-totals">{rows.map(([key,value])=><div className="owner-row" key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        <label>Tunai aktual (Rp, opsional)<input inputMode="numeric" placeholder="Tanpa uang modal" value={actual} onChange={e=>input(e.target.value.replace(/\D/g,''))}/></label>
        {!valid && <p className="owner-alert">Periksa nominal.</p>}
        <p className="owner-sub">Selisih dibandingkan dengan tunai dan COD dari pesanan selesai. Nominal aktual hanya muncul di rekap ini dan PDF.</p>
        {save.error && <p className="owner-alert" role="alert">{save.error}</p>}
        <Button disabled={!valid||save.busy} onClick={()=>save.run(async()=>{await (await import('./pdf')).dailyPdf(d.day,rows)})}>Unduh rekap PDF</Button>
      </div>}
  </Panel>
}
