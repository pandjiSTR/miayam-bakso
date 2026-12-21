import { z } from 'zod'
import { money } from '../../lib/warung.ts'
import { timeZone } from '../../lib/format.ts'
import { methodSchema } from '../catalog/catalog.ts'
import { receiptSchema } from '../orders/localOrders.ts'

const count=z.int().nonnegative()
const service=receiptSchema.shape.service
export const reportSchema=z.object({
  cancelled:z.array(z.object({number:z.string(),at:z.iso.datetime({offset:true}),reason:z.string()})).optional(),
  revenue:money,transactions:count,average:money,delivery_fee:money,food_qty:money,active:count,
  hourly:z.array(z.object({hour:z.int().min(0).max(23),revenue:money})),
  trend:z.array(z.object({day:z.iso.date(),revenue:money})),
  products:z.array(z.object({product_id:z.uuid(),name:z.string(),units:money})),
  methods:z.partialRecord(methodSchema,count),services:z.partialRecord(service,count),
  orders:z.array(z.object({id:z.uuid(),order_no:z.string(),channel:z.enum(['web','pos']),
    service,method:methodSchema,total:money,completed_at:z.iso.datetime({offset:true})})),
})
export type Report=z.infer<typeof reportSchema>
export const periods=['Hari ini','Kemarin','7 hari','30 hari','Bulan ini','Kustom'] as const
export type Period=typeof periods[number]
export type Range={from:string;to:string;method?:string;service?:string;channel?:string}
const dateKey=new Intl.DateTimeFormat('sv-SE',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'})
export function todayWib(now=new Date()) { return dateKey.format(now) }

function shift(day:string,offset:number) {
  const date=new Date(day+'T00:00:00Z')
  date.setUTCDate(date.getUTCDate()+offset)
  return date.toISOString().slice(0,10)
}
export function dateRange(period:Period,today:string,custom:Range) {
  if(period==='Kustom') return custom
  if(period==='Bulan ini')return {from:today.slice(0,8)+'01',to:today}
  const to=period==='Kemarin'?shift(today,-1):today
  return {from:shift(to,period==='7 hari'?-6:period==='30 hari'?-29:0),to}
}

// Tampilkan hari tanpa transaksi sebagai nol. Untuk periode panjang, sajikan titik penjualan saja.
export function dailyRevenue(trend:Report['trend'],{from,to}:Range) {
  if(Date.parse(to)-Date.parse(from)>365*86400000) return trend
  const values=new Map(trend.map(row=>[row.day,row.revenue]))
  const rows:Report['trend']=[]
  for(let day=from;day<=to;day=shift(day,1)) {
    rows.push({day,revenue:values.get(day)??0})
    if(day===to) break
  }
  return rows
}

const hourKey=new Intl.DateTimeFormat('id-ID',{hour:'2-digit',hourCycle:'h23',timeZone})
export function hourlyRevenue(hourly:Report['hourly'],day:string,now=new Date()) {
  const last=day===todayWib(now)?Math.max(Number(hourKey.format(now)),hourly.at(-1)?.hour??0):23
  const values=new Map(hourly.map(row=>[row.hour,row.revenue]))
  return Array.from({length:last+1},(_,hour)=>({
    label:String(hour).padStart(2,'0')+'.00',revenue:values.get(hour)??0,
  }))
}

export function previousRange({from,to,...filters}:Range):Range {
  const days=(Date.parse(to)-Date.parse(from))/86400000+1
  return {...filters,from:shift(from,-days),to:shift(from,-1)}
}
export function compareMetric(now:number,before:number){
  if(now===before) return 'Tetap'
  if(!before) return 'Sebelumnya 0'
  const percent=(Math.abs(now-before)*100/before).toLocaleString('id-ID',{maximumFractionDigits:1})
  return (now>before?'Naik ':'Turun ')+percent+'%'
}
