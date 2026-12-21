import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Bike, ChartColumn, ChevronRight, ClipboardList, ReceiptText, Soup, Wallet } from 'lucide-react'
import { Area, AreaChart, CartesianGrid, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatDateWib, formatTimeWib, formatRupiah as rp } from '@/lib/format'
import { Button } from '@/components/ui/button'
import { serviceNames } from '../cart/estimate'
import { admin } from './client'
import { catalogStore, refreshCatalog } from '../catalog/useCatalog'
import type { Entry } from './model'
import { ExportActions } from './Documents'
import { OrderPanel } from './Orders'
import { dailyRevenue, hourlyRevenue, dateRange, previousRange, compareMetric, periods, reportSchema, todayWib, type Period, type Range, type Report } from './sales'
import { Retry } from './shared'
import { useRemote } from './useRemote'
import './overview.css'

const colors=['#b90000','#233955','#d68719']
const methods={cash:'Tunai',qris:'QRIS',transfer:'Transfer'}
const shortDate=new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'short',timeZone:'Asia/Jakarta'})
const compact=new Intl.NumberFormat('id-ID',{notation:'compact',maximumFractionDigits:1})

type Props={version:number;active:Entry[]|undefined}

function Distribution({title,entries}:{title:string;entries:[string,number][]}) {
  const rows=entries.map(([name,value],i)=>({name,value,fill:colors[i]}))
  const total=rows.reduce((n,x)=>n+x.value,0)
  return <section className="report-box">
    <h2>{title}</h2>
    <div className="distribution">
      <div className="donut" aria-hidden="true">
        <PieChart width={114} height={114} accessibilityLayer={false}>
          <Pie data={rows} dataKey="value" innerRadius={38} outerRadius={54} startAngle={90}
            endAngle={-270} isAnimationActive={false} strokeWidth={2}/>
        </PieChart>
        <strong>{total}</strong>
      </div>
      <dl>{rows.map(row=><div key={row.name} className="owner-row">
        <dt><i style={{backgroundColor:row.fill}}/>{row.name}</dt><dd>{row.value}</dd>
      </div>)}</dl>
    </div>
  </section>
}

function Trend({report,range}:{report:Report;range:Range}) {
  const single=range.from===range.to
  const rows=single?hourlyRevenue(report.hourly,range.from).map(row=>({...row,description:row.label+' WIB'})):
    dailyRevenue(report.trend,range).map(row=>({
      ...row,label:shortDate.format(new Date(row.day)),description:formatDateWib(new Date(row.day)),
    }))
  return <section className="report-box">
    <h2>Tren omzet</h2>
    <p className="owner-sub">{single?'Per jam WIB':'Per hari'} · Tanpa ongkir</p>
    <div className="trend">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={rows} margin={{left:0,right:16,top:12,bottom:0}}>
          <defs><linearGradient id="omzet" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#b90000" stopOpacity=".2"/>
            <stop offset="100%" stopColor="#b90000" stopOpacity=".01"/>
          </linearGradient></defs>
          <CartesianGrid vertical={false} stroke="#e6e1dd" strokeDasharray="3 5"/>
          <XAxis dataKey="label" minTickGap={22} tickLine={false} axisLine={false} fontSize={12}/>
          <YAxis width={54} tickFormatter={v=>compact.format(Number(v))} tickLine={false} axisLine={false} fontSize={12}/>
          <Tooltip contentStyle={{border:'none',borderRadius:14,boxShadow:'var(--shadow)'}} formatter={value=>rp(Number(value))}/>
          <Area dataKey="revenue" name="Omzet" type="linear" dot={rows.length<10}
            stroke="#b90000" strokeWidth={2.5} fill="url(#omzet)" isAnimationActive={false}/>
        </AreaChart>
      </ResponsiveContainer>
    </div>
    <details><summary>{single?'Angka per jam':'Angka per tanggal'}</summary>
        <dl>{rows.map(row=><div key={row.description} className="owner-row">
          <dt>{row.description}</dt><dd>{rp(row.revenue)}</dd>
        </div>)}</dl>
      </details>
  </section>
}

function Rankings({items}:{items:Report['products']}) {
  const products=catalogStore(state=>state.data?.products)
  useEffect(()=>{ if (!catalogStore.getState().data) void refreshCatalog() },[])
  const photos=new Map(products?.map(p=>[p.id,p.photo]))
  const max=items[0]?.units || 1
  return <section className="report-box">
    <h2>Penjualan produk</h2><p className="owner-sub">Jumlah unit terjual</p>
    <ol className="ranking">{items.map(p=><li key={p.product_id}>
      <div className="owner-row"><span>{photos.get(p.product_id) &&
        <img alt="" loading="lazy" src={photos.get(p.product_id) ?? undefined}/>}{p.name}</span><strong>{p.units}</strong></div>
      <div><i style={{width:(100*p.units/max)+'%'}}/></div>
    </li>)}</ol>
  </section>
}

function Sales({range,version,active}:Props & {range:Range}) {
  const {data:r,error,refresh}=useRemote(async signal=>reportSchema.parse(await admin('get_sales_summary',range,signal)),version)
  const before=previousRange(range)
  const previous=useRemote(async signal=>reportSchema.parse(await admin('get_sales_summary',before,signal)))
  const [expanded,expand]=useState(false)
  const [id,select]=useState('')
  if(error) return <Retry error={error} retry={refresh}/>
  if(!r) return <p role="status" className="loading-bar">Memuat ringkasan…</p>
  return <>
    <ExportActions report={r} range={range}/>
    <p className="owner-sub mb-3">{previous.error?'Perbandingan belum tersedia.':previous.data?
      'Dibandingkan '+formatDateWib(new Date(before.from))+(before.from!==before.to?' – '+formatDateWib(new Date(before.to)):''):'Memuat perbandingan…'}</p>
    <dl className="sales-metrics">
      <div><dt><Wallet/>Omzet</dt><dd>{rp(r.revenue)}</dd>{previous.data && <small>{compareMetric(r.revenue,previous.data.revenue)}</small>}</div>
      <div><dt><ReceiptText/>Transaksi</dt><dd>{r.transactions}</dd>{previous.data && <small>{compareMetric(r.transactions,previous.data.transactions)}</small>}</div>
      <div><dt><Soup/>Porsi makanan</dt><dd>{r.food_qty}</dd>{previous.data && <small>{compareMetric(r.food_qty,previous.data.food_qty)}</small>}</div>
      <div><dt><ChartColumn/>Rata-rata transaksi</dt><dd>{rp(r.average)}</dd>{previous.data && <small>{compareMetric(r.average,previous.data.average)}</small>}</div>
      <div><dt><Bike/>Ongkir</dt><dd>{rp(r.delivery_fee)}</dd>{previous.data && <small>{compareMetric(r.delivery_fee,previous.data.delivery_fee)}</small>}</div>
    </dl>
    <Link to="/admin/orders" className="sales-active">
      <ClipboardList size={20}/>{active?.length??r.active} pesanan aktif saat ini<ChevronRight size={18}/>
    </Link>
    <div className="action-summary">
      <Link to="/admin/orders"><b>{active?.filter(o=>o.payment_status==='pending_review').length??'–'}</b> Perlu verifikasi</Link>
      <Link to="/admin/chat"><b>{active?.filter(o=>o.awaiting_reply).length??'–'}</b> Belum dibalas</Link>
    </div>
    {!r.transactions?<div className="owner-empty">
      <h2>Belum ada transaksi pada periode ini</h2>
      <p className="owner-sub">Hanya transaksi yang selesai dan lunas yang masuk laporan.</p>
    </div>:<>
      <div className="charts">
        <Trend report={r} range={range}/>
        <Rankings items={r.products}/>
        <Distribution title="Metode pembayaran" entries={([
          'cash','qris','transfer',
        ] as const).map(m=>[methods[m],r.methods[m]??0])}/>
        <Distribution title="Layanan" entries={([
          'dine_in','pickup','delivery',
        ] as const).map(s=>[serviceNames[s],r.services[s]??0])}/>
      </div>
      <section className="sales-list">
        <h2>{expanded?'Rincian transaksi':'Transaksi terbaru'}</h2>
        <p className="owner-sub">Total termasuk ongkir · Waktu selesai dalam WIB</p>
        {(expanded?r.orders:r.orders.slice(0,5)).map(o=>{
          const time=new Date(o.completed_at)
          return <button key={o.id} onClick={()=>select(o.id)} aria-haspopup="dialog">
            <span><strong>#{o.order_no} · {o.channel==='pos'?'Kasir':'Web'}</strong>
              <small>{formatDateWib(time)} · {formatTimeWib(time)}</small></span>
            <span>{serviceNames[o.service]} · {methods[o.method]}</span>
            <strong>{rp(o.total)}</strong><ChevronRight size={18}/>
          </button>
        })}
        {r.orders.length>5 && <button className="owner-link" onClick={()=>expand(!expanded)}>{expanded?'Ringkas':'Lihat semua transaksi'}</button>}
      </section>
      {id && <OrderPanel mode="history" version={0} id={id} close={()=>select('')}/>}
    </>}
  </>
}

export default function Overview(props:Props) {
  const [today,setToday]=useState(()=>todayWib())
  const [period,choose]=useState<Period>('Hari ini')
  const [custom,setCustom]=useState({from:today,to:today})
  const [dates,change]=useState(custom)
  useEffect(()=>{
    function sync(){setToday(todayWib())}
    const timer=window.setInterval(sync,30000)
    document.addEventListener('visibilitychange',sync)
    return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',sync)}
  },[])
  const range=dateRange(period,today,custom)
  const invalid=dates.from.length!==10 || dates.to.length!==10 || dates.from>dates.to
  return <div className="report-page">
    <title>Ringkasan · Mie Ayam Bakso Pak Dodo</title>
    <div className="owner-heading"><h1>Ringkasan</h1></div>
    <div className="sales-period" role="group" aria-label="Periode laporan">
      {periods.map(p=><button key={p} aria-pressed={p===period} onClick={()=>choose(p)}>{p}</button>)}
    </div>
    {period==='Kustom' && <form className="owner-form sales-dates" onSubmit={e=>{e.preventDefault();if(!invalid)setCustom(dates)}}>
      <label>Dari tanggal<input type="date" value={dates.from} required onChange={e=>change({...dates,from:e.target.value})}/></label>
      <label>Sampai tanggal<input type="date" value={dates.to} required onChange={e=>change({...dates,to:e.target.value})}/></label>
      <Button type="submit" disabled={invalid}>Terapkan</Button>
      {invalid && <p role="alert" className="owner-alert">Lengkapi tanggal dan pastikan tanggal akhir tidak mendahului tanggal awal.</p>}
    </form>}
    <p className="owner-sub sales-caption">{formatDateWib(new Date(range.from))}
      {range.from!==range.to && ' – '+formatDateWib(new Date(range.to))} · WIB</p>
    <Sales key={range.from+range.to} range={range} {...props}/>
  </div>
}
