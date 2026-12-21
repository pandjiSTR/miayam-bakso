import writeExcelFile, { type Cell } from 'write-excel-file/browser'
import { brand } from '../catalog/catalog'
import { reportData } from './reportData'
import type { Report,Range } from './sales'

const header=(...titles:string[]):Cell[]=>titles.map(value=>({
  value,type:String,fontWeight:'bold',backgroundColor:'#A30000',textColor:'#FFFFFF'
}))
const number=(value:number):Cell=>({value,type:Number,format:'#,##0;(#,##0);"-"',align:'right'})
export async function salesExcel(r:Report,range:Range){
  const {filename,period,metrics,rows}=reportData(r,range)
  await writeExcelFile([
    {sheet:'Ringkasan',columns:[{width:36},{width:70}],data:[
      header(brand,'Laporan penjualan'),['Periode',period],['Status','Selesai dan lunas'],
      ...metrics.map(([k,v])=>[k,number(v)])]},
    {sheet:'Transaksi',columns:[18,17,17,13,22,18,30].map(width=>({width})),data:[
      header('Pesanan','Tanggal','Jam','Kanal','Layanan','Pembayaran','Total termasuk ongkir (Rp)'),
      ...rows.map(([no,date,time,channel,service,method,total])=>[no,date,time,channel,service,method,number(total)])]},
    {sheet:'Pembatalan',columns:[{width:18},{width:30},{width:65}],data:[
      header('Pesanan','Waktu WIB','Alasan'),...(r.cancelled??[]).map(c=>[c.number,new Date(c.at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'}),c.reason])]},
    {sheet:'Produk',columns:[{width:45},{width:19}],data:[
      header('Nama produk','Unit terjual'),...r.products.map(p=>[p.name,number(p.units)])]},
    {sheet:'Omzet harian',columns:[{width:22},{width:30}],data:[
      header('Tanggal WIB','Omzet tanpa ongkir (Rp)'),...r.trend.map(d=>[d.day,number(d.revenue)])]}
  ]).toFile(filename+'.xlsx')
}
