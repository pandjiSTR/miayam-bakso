import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { brand, productPhoto } from '../catalog/catalog'
import { formatRupiah } from '@/lib/format'
import { receiptLines,type Receipt,type Paper } from './print'
import { reportData } from './reportData'
import type { Report,Range } from './sales'

function safe(text:string){return text.replace(/[^\x20-\x7e\xa0-\xff]/gu,'?')}
async function save(doc:PDFDocument,name:string){
  const bytes=await doc.save()
  const href=URL.createObjectURL(new Blob([new Uint8Array(bytes)],{type:'application/pdf'}))
  const link=document.createElement('a')
  link.href=href
  link.download=name+'.pdf'
  link.click()
  window.setTimeout(()=>URL.revokeObjectURL(href),30000)
}
export async function receiptPdf(o:Receipt,width:Paper){
  const doc=await PDFDocument.create()
  const font=await doc.embedFont(StandardFonts.Courier)
  const lines=receiptLines(o,width)
  async function logo(){
    try {
      const img=new Image()
      img.crossOrigin='anonymous'
      img.src=o.shop?.logo_path?productPhoto('',o.shop.logo_path):'/icon-192.png'
      await img.decode()
      const canvas=document.createElement('canvas')
      canvas.width=canvas.height=144
      const ctx=canvas.getContext('2d')
      if(!ctx)return
      ctx.drawImage(img,0,0,144,144)
      return await doc.embedPng(canvas.toDataURL('image/png'))
    }catch{ /* Rincian pembayaran tetap dapat diunduh saat logo tidak tersedia. */ }
  }
  const image=await logo()
  const titleFont=await doc.embedFont(StandardFonts.HelveticaBold)
  for(let start=0;start<lines.length;start+=125){
    const block=lines.slice(start,start+125)
    const height=block.length*12+24+(start?0:image?62:24)
    const page=doc.addPage([width*72/25.4,height])
    if(!start){
      if(image)page.drawImage(image,{width:36,height:36,x:page.getWidth()/2-18,y:height-42})
      const title='#'+o.order_no
      page.drawText(title,{font:titleFont,size:14,x:(page.getWidth()-titleFont.widthOfTextAtSize(title,14))/2,y:height-(image?59:21)})
    }
    block.forEach((line,index)=>page.drawText(safe(line),{font,size:8,x:11,y:(block.length-index)*12+6}))
  }
  await save(doc,'Struk-'+o.order_no)
}

export async function salesPdf(r:Report,range:Range){
  const doc=await PDFDocument.create()
  const regular=await doc.embedFont(StandardFonts.Helvetica)
  const bold=await doc.embedFont(StandardFonts.HelveticaBold)
  const {filename,period,metrics,rows}=reportData(r,range)
  const red=rgb(.68,0,0)
  function sheet(){
    const page=doc.addPage([595,842])
    page.drawText(brand,{x:34,y:786,size:20,font:bold,color:red})
    page.drawText('Laporan penjualan  /  '+period,{x:34,y:762,size:9,font:regular})
    page.drawText('Selesai dan lunas  ·  Omzet tidak termasuk ongkir',{x:34,y:26,size:9,font:regular})
    page.drawText('Hal. '+doc.getPageCount(),{x:513,y:26,size:9,font:regular})
    return page
  }
  let page=sheet()
  let y=726
  function row(left:string,right:string,heading=false){
    const font=heading?bold:regular
    const size=heading?11:10
    const color=heading?red:rgb(.13,.11,.1)
    if(heading)page.drawRectangle({x:34,y:y-7,width:527,height:23,color:rgb(1,.94,.92)})
    page.drawText(safe(left),{x:42,y,size,font,color,maxWidth:385})
    page.drawText(right,{x:550-font.widthOfTextAtSize(right,size),y,size,font,color})
    y-=23
  }
  row('Ringkasan','Nilai',true)
  for(const [key,value] of metrics)row(key,value.toLocaleString('id-ID'))
  for(const table of [
    {left:'Produk',right:'Unit',entries:r.products.map(p=>[p.name,p.units.toLocaleString('id-ID')] as const)},
    {left:'Pembatalan',right:'Waktu WIB',entries:(r.cancelled??[]).map(c=>['#'+c.number+'   '+c.reason,new Date(c.at).toLocaleString('id-ID',{timeZone:'Asia/Jakarta'})] as const)},
    {left:'Transaksi selesai',right:'Total termasuk ongkir',entries:rows.map(([no,date,time,channel,service,method,total])=>
      ['#'+no+'   '+date+'   '+time+'   '+channel+'   '+service+'   '+method,formatRupiah(total)] as const)}
  ]){
    if(y<112){page=sheet();y=726}
    y-=14
    row(table.left,table.right,true)
    if(!table.entries.length)row('Belum ada data','-')
    for(const [name,value] of table.entries){
      let remaining=safe(name)
      do{
        if(y<60){page=sheet();y=726;row(table.left,table.right,true)}
        let n=remaining.length
        while(n>1 && regular.widthOfTextAtSize(remaining.slice(0,n),10)>380)n--
        row(remaining.slice(0,n),remaining===safe(name)?value:'')
        remaining=remaining.slice(n)
      }while(remaining)
    }
  }
  await save(doc,filename)
}

export async function dailyPdf(day:string,rows:string[][]){
  const doc=await PDFDocument.create()
  const page=doc.addPage([420,595])
  const bold=await doc.embedFont(StandardFonts.HelveticaBold)
  const red=rgb(.68,0,0)
  page.drawText(brand,{font:bold,size:17,x:24,y:550,color:red})
  page.drawText('Rekap tutup kasir  /  '+day+' WIB',{size:12,x:24,y:523})
  rows.forEach(([label="",value=""],i)=>{
    const y=480-i*29
    page.drawText(safe(label),{size:11,x:24,y})
    page.drawText(safe(value),{font:bold,size:11,x:396-bold.widthOfTextAtSize(safe(value),11),y})
  })
  page.drawText('Selesai dan lunas. Omzet di luar ongkir. Total diterima termasuk ongkir.',{size:9,x:24,y:40})
  await save(doc,'Rekap-kasir-'+day)
}
