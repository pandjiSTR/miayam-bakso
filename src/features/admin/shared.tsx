import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { message } from './client'

export function Panel({title,close,children,busy=false}:{
  title:string;close:()=>void;children:ReactNode;busy?:boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const node=ref.current
    node?.showModal()
    return ()=>node?.close()
  },[])
  return <dialog ref={ref} className="owner-panel" aria-labelledby="owner-panel-title"
    onCancel={e=>{e.preventDefault();if(!busy)close()}}>
    <header><h2 id="owner-panel-title">{title}</h2>
      <button className="owner-icon" disabled={busy} aria-label="Tutup panel" onClick={close}><X/></button>
    </header>
    <div className="panel-body">{children}</div>
  </dialog>
}

export function Retry({error,retry}:{error:string;retry:()=>void}) {
  return <div className="owner-alert" role="alert">{error} <button className="owner-link" onClick={retry}>Coba lagi</button></div>
}

export function Actions({cancel,busy,error,label='Simpan perubahan'}:{
  cancel:()=>void;busy:boolean;error:string;label?:string
}) {
  return <footer className="editor-actions">
    {error && <p className="owner-alert" role="alert">{error}</p>}
    <div className="owner-row"><Button variant="ghost" disabled={busy} onClick={cancel}>Batal</Button>
      <Button type="submit" disabled={busy}>{busy ? 'Menyimpan…' : error ? 'Coba lagi' : label}</Button></div>
  </footer>
}

export function useSave() {
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function run(task:()=>Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try {await task()} catch (e) {setError(message(e))}
    finally {setBusy(false)}
  }
  return {busy,error,run,setError}
}

export function Picture({title,file,select,src,qr=false}:{
  title:string;file:File|null;select:(file:File|null)=>void;src?:string|null|undefined;qr?:boolean
}) {
  const previewRef=useRef<HTMLImageElement>(null)
  useEffect(()=>{
    if (!file) return
    const preview=URL.createObjectURL(file)
    if (previewRef.current) previewRef.current.src=preview
    return ()=>URL.revokeObjectURL(preview)
  },[file])
  return <section className="picture-field">
    {(file || src) && <img ref={previewRef} src={file ? undefined : src || undefined} alt={'Pratinjau '+title.toLowerCase()} />}
    <label>{title}
      <span className="file-control"><span>{file?.name || 'Pilih gambar'}</span>
        <input type="file" aria-label={title} accept="image/jpeg,image/png,image/webp"
          onChange={e=>select(e.target.files?.[0] ?? null)}/>
      </span>
      <small>PNG, JPEG atau WebP hingga {qr ? '2' : '5'} MB.</small>
    </label>
  </section>
}
