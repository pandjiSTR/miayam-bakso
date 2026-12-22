import { DailyClose } from './DailyClose'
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

function Insights({r}:{r:Report}){
  const products=catalogStore(s=>s.data?.products)
  const hours=Array<number>(24).fill(0)
  const clock=new Intl.DateTimeFormat('en-GB',{hour:'2-digit',hourCycle:'h23',timeZone:'Asia/Jakarta'})
  for(const o of r.orders){
    const h=Number(clock.format(new Date(o.completed_at)))
    hours[h]=(hours[h]??0)+1
  }
  const peak=Math.max(...hours)
  const hour=hours.indexOf(peak)
  const cash=r.orders.reduce((n,o)=>n+(o.method==='cash'?o.total:0),0)
  const least=products?.map(p=>({name:p.name,n:r.products.find(v=>v.product_id===p.id)?.units??0})).sort((a,b)=>a.n-b.n)[0]
  const web=r.orders.filter(o=>o.channel==='web').length
  return <section className="report-box insights">
    <h2>Pola penjualan</h2>
    <p className="owner-sub">Berdasarkan transaksi selesai dan lunas pada periode terpilih.</p>
    <p>Jam selesai tersibuk <strong>{String(hour).padStart(2,'0')}.00–{String(hour).padStart(2,'0')}.59 WIB</strong> · {peak} transaksi</p>
    <p>Terlaris <strong>{r.products[0]?.name}</strong> · {r.products[0]?.units} unit</p>
    {least && <p>Penjualan terendah <strong>{least.name}</strong> · {least.n} unit</p>}
    <p>Tunai diterima termasuk ongkir <strong>{rp(cash)}</strong></p>
    <Distribution title="Kanal transaksi" entries={[[ 'Web',web],['Kasir',r.transactions-web]]}/>
  </section>
}

function Sales({range,version,active,full}:Props & {range:Range;full:boolean}) {
  const {data:r,error,refresh}=useRemote(async signal=>reportSchema.parse(await admin('get_sales_summary',range,signal)),version)
  const before=previousRange(range)
  const previous=useRemote(async signal=>reportSchema.parse(await admin('get_sales_summary',before,signal)))
  const [expanded,expand]=useState(full)
  const [now,tick]=useState(Date.now)
  useEffect(()=>{const id=setInterval(()=>tick(Date.now()),30000);return ()=>clearInterval(id)},[])
  const [id,select]=useState('')
  if(error) return <Retry error={error} retry={refresh}/>
  if(!r) return <p role="status" className="loading-bar">Memuat ringkasan…</p>
  const comparison=r.transactions || previous.data?.transactions ? previous.data : undefined
  const activeCount=active?.length??r.active
  const priorities=[
    {to:'/admin/orders?filter=new',label:'Pesanan baru',count:active?.filter(o=>o.status==='new').length},
    {to:'/admin/orders?filter=late',label:'Menunggu ≥15 menit',count:active?.filter(o=>o.status==='new' && now-Date.parse(o.created_at)>=900000).length},
    {to:'/admin/orders?filter=verify',label:'Perlu verifikasi',count:active?.filter(o=>o.payment_status==='pending_review').length},
    {to:'/admin/chat?filter=reply',label:'Belum dibalas',count:active?.filter(o=>o.awaiting_reply).length},
  ]
  return <>
    {previous.error && <p className="sales-comparison">Perbandingan belum tersedia.</p>}
    {comparison && <p className="sales-comparison">Dibandingkan {dateLabel(before)}</p>}
    <dl className="sales-metrics">
      <div><dt><Wallet/>Omzet</dt><dd>{rp(r.revenue)}</dd>{comparison && <small>{compareMetric(r.revenue,comparison.revenue)}</small>}</div>
      <div><dt><ReceiptText/>Transaksi</dt><dd>{r.transactions}</dd>{comparison && <small>{compareMetric(r.transactions,comparison.transactions)}</small>}</div>
      <div><dt><Soup/>Porsi makanan</dt><dd>{r.food_qty}</dd>{comparison && <small>{compareMetric(r.food_qty,comparison.food_qty)}</small>}</div>
      <div><dt><ChartColumn/>Rata-rata transaksi</dt><dd>{rp(r.average)}</dd>{comparison && <small>{compareMetric(r.average,comparison.average)}</small>}</div>
      <div><dt><Bike/>Ongkir</dt><dd>{rp(r.delivery_fee)}</dd>{comparison && <small>{compareMetric(r.delivery_fee,comparison.delivery_fee)}</small>}</div>
    </dl>
    <Link to="/admin/orders" className="sales-active" data-empty={activeCount===0}>
      <ClipboardList size={20}/>{activeCount} pesanan aktif saat ini<ChevronRight size={18}/>
    </Link>
    <div className="action-summary">
      {priorities.map(({to,label,count})=><Link key={to} to={to}><b data-empty={!count}>{count??'–'}</b> {label}</Link>)}
    </div>
    <ExportActions report={r} range={range}/>
    {full && <section className="report-box mb-5">
      <h2>Pembatalan · {r.cancelled?.length??0}</h2>
      <p className="owner-sub">Berdasarkan waktu pembatalan. Tidak masuk omzet.</p>
      {r.cancelled?.map(c=><p className="my-3 wrap-anywhere" key={c.number}><strong>#{c.number}</strong> · {formatDateWib(new Date(c.at))} {formatTimeWib(new Date(c.at))} WIB · {c.reason}</p>)}
    </section>}
    {!r.transactions?<div className="owner-empty">
      <h2>Belum ada transaksi pada periode ini</h2>
      <p className="owner-sub">Hanya transaksi yang selesai dan lunas yang masuk laporan.</p>
    </div>:<>
      <div className="charts">
        <Trend report={r} range={range}/>
        <Insights r={r}/>
        <Rankings items={r.products}/>
        <section className="report-box"><h2>Perbandingan omzet</h2>
          {[['Periode ini',r.revenue],['Sebelumnya',previous.data?.revenue]].map(([label,value])=>typeof value==='number' && <div key={label} className="compare-bar">
            <div className="owner-row"><span>{label}</span><strong>{rp(value)}</strong></div>
            <progress value={value} max={Math.max(1,r.revenue,previous.data?.revenue??0)}/>
          </div>)}
        </section>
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

function dateLabel({from,to}:Range) {
  if(from===to) return formatDateWib(new Date(from))
  if(from.slice(0,7)===to.slice(0,7)) return Number(from.slice(-2))+'–'+formatDateWib(new Date(to))
  return formatDateWib(new Date(from))+' – '+formatDateWib(new Date(to))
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
  const [daily,openDaily]=useState(false)
  const [full,show]=useState(false)
  const [filters,filter]=useState<Partial<Range>>({})
  const range={...dateRange(period,today,custom),...(full?filters:{})}
  const invalid=dates.from.length!==10 || dates.to.length!==10 || dates.from>dates.to
  return <div className="report-page">
    <title>Ringkasan · Mie Ayam Bakso Pak Dodo</title>
    <div className="report-header">
      <div className="owner-heading"><h1>{full?'Laporan lengkap':'Ringkasan'}</h1>
        <Link className="owner-link" to="/admin/reviews">Ulasan</Link>
      </div>
      <div className="report-actions">
        <button onClick={()=>openDaily(true)}><Wallet size={17}/>Rekap tutup kasir</button>
        <button onClick={()=>show(!full)}><ChartColumn size={17}/>{full?'Kembali ke ringkasan':'Laporan lengkap'}</button>
      </div>
    </div>
    {daily && <DailyClose version={props.version} close={()=>openDaily(false)}/>}
    {full && <div className="sales-filters">
      {([['channel','Kanal',{web:'Web',pos:'Kasir'}],['method','Pembayaran',methods],['service','Layanan',serviceNames]] as const).map(([key,name,values])=>
        <label key={key}>{name}<select className="category-select" value={filters[key]??''}
          onChange={e=>{const next={...filters};if(e.target.value)next[key]=e.target.value;else delete next[key];filter(next)}}>
          <option value="">Semua</option>{Object.entries(values).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>)}
      <button className="owner-link" onClick={()=>filter({})}>Hapus filter</button>
    </div>}
    <div className="sales-period" role="group" aria-label="Periode laporan">
      {periods.map(p=><button key={p} aria-pressed={p===period} onClick={()=>choose(p)}>{p}</button>)}
    </div>
    {period==='Kustom' && <form className="owner-form sales-dates" onSubmit={e=>{e.preventDefault();if(!invalid)setCustom(dates)}}>
      <label>Dari tanggal<input type="date" value={dates.from} required onChange={e=>change({...dates,from:e.target.value})}/></label>
      <label>Sampai tanggal<input type="date" value={dates.to} required onChange={e=>change({...dates,to:e.target.value})}/></label>
      <Button type="submit" disabled={invalid}>Terapkan</Button>
      {invalid && <p role="alert" className="owner-alert">Lengkapi tanggal dan pastikan tanggal akhir tidak mendahului tanggal awal.</p>}
    </form>}
    <p className="sales-caption">{dateLabel(range)} · WIB</p>
    <Sales key={JSON.stringify([range,full])} full={full} range={range} {...props}/>
  </div>
}
