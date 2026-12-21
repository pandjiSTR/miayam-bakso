import { useState } from 'react'
import { Download, Printer } from 'lucide-react'
import { receiptLines, printReceipt, type Paper, type Receipt } from './print'
import type { Range,Report } from './sales'

export function ReceiptActions({order}:{order:Receipt}){
  const [width,choose]=useState<Paper>(58)
  const [busy,wait]=useState(false)
  const [error,fail]=useState(false)
  async function save(){
    wait(true)
    fail(false)
    try{await (await import('./pdf')).receiptPdf(order,width)}
    catch{fail(true)}
    finally{wait(false)}
  }
  return <div className="document-tools">
    <select aria-label="Lebar struk" className="category-select" value={width} onChange={e=>choose(e.target.value==='58'?58:80)}>
      <option value="58">58 mm</option><option value="80">80 mm</option>
    </select>
    <button onClick={()=>{try{fail(false);printReceipt(order,width)}catch{fail(true)}}}><Printer size={17}/>Cetak struk</button>
    <button disabled={busy} onClick={save}><Download size={17}/>Unduh struk PDF</button>
    {typeof navigator.share==='function' && <button onClick={async()=>{
      try{await navigator.share({title:'Struk #'+order.order_no,text:receiptLines(order,width).join('\n')})}
      catch(e){if(!(e instanceof DOMException && e.name==='AbortError'))fail(true)}
    }}>Bagikan struk</button>}
    {error && <p role="alert">Struk belum berhasil dibuat. Coba lagi.</p>}
  </div>
}

export function ExportActions({report,range}:{report:Report;range:Range}){
  const [busy,wait]=useState('')
  const [error,fail]=useState(false)
  async function download(kind:string){
    wait(kind)
    fail(false)
    try{
      if(kind==='PDF') await (await import('./pdf')).salesPdf(report,range)
      else await (await import('./excel')).salesExcel(report,range)
    }catch{fail(true)}
    finally{wait('')}
  }
  return <div className="document-tools">
    {['PDF','Excel'].map(kind=><button key={kind} disabled={!!busy} onClick={()=>download(kind)}>
      <Download size={17}/>{busy===kind?'Menyiapkan…':'Ekspor '+kind}
    </button>)}
    {error&&<p role="alert">Laporan belum berhasil diunduh. Periksa koneksi dan coba lagi.</p>}
  </div>
}
