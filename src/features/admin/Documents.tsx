import { useState } from 'react'
import { Download } from 'lucide-react'
import type { Range,Report } from './sales'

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
