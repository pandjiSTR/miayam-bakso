import { formatTimeWib } from '../../lib/format.ts'
import { serviceNames } from '../cart/estimate.ts'
import { todayWib, type Report, type Range } from './sales.ts'

export function reportData(r:Report,range:Range){
  const payment={cash:'Tunai',qris:'QRIS',transfer:'Transfer'}
  const name=(labels:Record<string,string>,key?:string)=>key ? labels[key]??'' : ''
  const scope=[range.channel==='web'?'Web':range.channel==='pos'?'Kasir':'',
    name(payment,range.method),name(serviceNames,range.service)].filter(Boolean).join(' / ')
  return {
    filename:'Penjualan-'+range.from+'-'+range.to,
    period:range.from+' s.d. '+range.to+' · WIB'+(scope?' · '+scope:''),
    metrics:[['Omzet tanpa ongkir (Rp)',r.revenue],['Transaksi',r.transactions],['Porsi makanan',r.food_qty],
      ['Rata-rata transaksi (Rp)',r.average],['Ongkir (Rp)',r.delivery_fee]] as const,
    rows:r.orders.map(o=>{
      const date=new Date(o.completed_at)
      return [o.order_no,todayWib(date),formatTimeWib(date),o.channel==='pos'?'Kasir':'Web',
        serviceNames[o.service],payment[o.method],o.total] as const
    })
  }
}
