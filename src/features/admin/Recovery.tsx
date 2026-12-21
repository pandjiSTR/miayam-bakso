import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { createClient } from '@supabase/supabase-js'
import { Button } from '@/components/ui/button'
import { endpoint, publicKey } from '@/lib/warung'
import { ShopLogo } from '../catalog/ShopLogo'

// Pemulihan tidak boleh mengganti sesi kasir atau menyimpan sesi baru di perangkat.
const memory=new Map<string,string>()
const storage={
  getItem:(key:string)=>key.includes('code-verifier')?localStorage.getItem(key):memory.get(key)??null,
  setItem:(key:string,value:string)=>{
    if(key.includes('code-verifier')) localStorage.setItem(key,value)
    else memory.set(key,value)
  },
  removeItem:(key:string)=>{
    if(key.includes('code-verifier')) localStorage.removeItem(key)
    else memory.delete(key)
  },
}
const recovery=endpoint && publicKey ? createClient(endpoint,publicKey,{auth:{
  storageKey:'pak-dodo.recovery.'+endpoint, storage, flowType:'pkce', detectSessionInUrl:false,
  autoRefreshToken:false,
}}) : null

async function exchange() {
  const query=new URLSearchParams(location.search)
  const code=query.get('code')
  const flowId=query.get('sb_flow_id')
  history.replaceState(history.state,'','/admin/pulihkan')
  if(!code || !recovery) return false
  try{
    const result=await recovery.auth.exchangeCodeForSession(code,flowId?{flowId}:undefined)
    return !result.error && 'redirectType' in result.data && result.data.redirectType==='recovery' && !!result.data.session
  }catch{return false}
}
let attempt:Promise<boolean>|undefined
export default function Recovery({reset}:{reset:boolean}) {
  const [step,change]=useState(reset?'checking':'request')
  const [busy,wait]=useState(false)
  const [error,fail]=useState('')
  useEffect(()=>{
    if(!reset) return
    let active=true
    attempt??=exchange()
    void attempt.then(ok=>{if(active) change(ok?'password':'expired')})
    return ()=>{active=false}
  },[reset])
  async function submit(form:FormData){
    if(!recovery || busy) return
    fail('')
    wait(true)
    try {
      if(step==='request'){
        const result=await recovery.auth.resetPasswordForEmail(String(form.get('email')).trim(),{redirectTo:location.origin+'/admin/pulihkan'})
        if(result.error) throw result.error
        change('sent')
      }else if(step==='password'){
        const password=String(form.get('new-password'))
        if(password!==form.get('confirm')) return fail('Kedua kata sandi harus sama.')
        const result=await recovery.auth.updateUser({password})
        if(result.error) throw result.error
        change('done')
        await recovery.auth.signOut({scope:'local'})
      }
    }catch{
      fail(step==='request'?'Permintaan belum berhasil. Tunggu sebentar dan coba lagi.':'Kata sandi belum dapat diubah. Coba kata sandi lain atau minta tautan baru.')
    }finally{wait(false)}
  }
  return <div className="owner owner-login"><section>
    <title>Pemulihan akses · Pak Dodo</title>
    <span className="owner-logo"><ShopLogo path={null}/></span>
    <h1>{step==='password'?'Buat kata sandi baru':'Pemulihan akses'}</h1>
    {step==='checking' && <p role="status">Memeriksa tautan…</p>}
    {step==='expired' && <p role="alert">Tautan tidak berlaku. Minta tautan baru dan buka di browser yang sama.</p>}
    {step==='sent' && <p role="status">Jika email terdaftar, tautan pemulihan akan dikirim. Buka lewat browser dan perangkat yang sama.</p>}
    {step==='done' && <p role="status">Kata sandi diperbarui. Silakan masuk kembali.</p>}
    {(step==='request'||step==='password') && <form className="owner-form" onSubmit={e=>{e.preventDefault();void submit(new FormData(e.currentTarget))}}>
      {step==='request' && <p className="owner-sub">Buka tautan pemulihan di browser dan perangkat yang sama dengan yang digunakan di sini.</p>}
      {step==='request'?<label>Email pemilik<input name="email" type="email" required autoComplete="email"/></label>:<>
        <label>Kata sandi baru<input name="new-password" minLength={8} required autoComplete="new-password" type="password"/></label>
        <label>Ulangi kata sandi<input name="confirm" minLength={8} required autoComplete="new-password" type="password"/></label>
        <small>Gunakan minimal 8 karakter.</small>
      </>}
      {error && <p role="alert" className="owner-alert">{error}</p>}
      <Button disabled={busy||!recovery} type="submit">{busy?'Memproses…':step==='request'?'Kirim tautan pemulihan':'Simpan kata sandi'}</Button>
    </form>}
    <Link to="/admin" reloadDocument className="owner-link mt-5">Kembali ke login</Link>
  </section><div className="login-photo" aria-hidden="true"/></div>
}
