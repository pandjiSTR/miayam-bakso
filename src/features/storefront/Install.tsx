import { Button } from "@/components/ui/button"
import { useState, useSyncExternalStore } from 'react'
import { Download } from 'lucide-react'

type Prompt = ()=>Promise<unknown>
let pending:Prompt|null=null
const listeners=new Set<()=>void>()
function update(value:Prompt|null) {
  pending=value
  for (const notify of listeners) notify()
}
window.addEventListener('beforeinstallprompt',e=>{
  if ('prompt' in e && typeof e.prompt==='function') {
    const request=e.prompt.bind(e)
    e.preventDefault()
    update(async()=>request())
  }
})
window.addEventListener('appinstalled',()=>update(null))
function subscribe(notify:()=>void) {
  listeners.add(notify)
  return ()=>{listeners.delete(notify)}
}
export function Install(){
  const [help,show]=useState(false)
  const event=useSyncExternalStore(subscribe,()=>pending)
  if (matchMedia('(display-mode: standalone)').matches) return null
  return <section className="info-section">
    <h2>Aplikasi Pak Dodo</h2>
    <Button className="mt-4 w-full" onClick={()=>{
      if(!event) return show(!help)
      void event().catch(()=>show(true))
      update(null)
    }}><Download size={20}/>Unduh</Button>
    {help && <p role="status">Di iPhone, buka Bagikan di Safari lalu pilih Tambahkan ke Layar Utama. Di perangkat lain, buka menu browser dan pilih Instal aplikasi atau Tambahkan ke Layar Utama jika tersedia.</p>}
    <p className="hint">Koneksi internet diperlukan untuk memesan.</p>
  </section>
}
