import { useSyncExternalStore } from 'react'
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
  const event=useSyncExternalStore(subscribe,()=>pending)
  if (matchMedia('(display-mode: standalone)').matches) return null
  return <section className="info-section">
    <h2><Download/>Pasang di perangkat</h2>
    {event?<button className="text-action" onClick={()=>{void event().catch(()=>undefined);update(null)}}>Pasang Pak Dodo</button>:
      <p>Di menu browser, pilih Instal aplikasi atau Tambahkan ke Layar Utama jika tersedia. Di iPhone, buka menu Bagikan di Safari.</p>}
    <p className="hint">Koneksi internet diperlukan untuk memesan.</p>
  </section>
}
