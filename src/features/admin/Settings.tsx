import { CalendarFields, PauseFields, Activity } from './Operations'
import { CalendarDays, Timer, ReceiptText, History } from 'lucide-react'
import { notify } from '@/components/Feedback'
import { ShopPin } from './ShopPin'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { ChevronRight, Clock3, CreditCard, LogOut, Store, Trash2, Truck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { productPhoto } from '../catalog/catalog'
import { refreshCatalog } from '../catalog/useCatalog'
import { admin, client, upload } from './client'
import { invalidRate, phoneLink, settingsSchema, type Settings } from './model'
import { Actions, Panel, Picture, Retry, useSave } from './shared'
import { useRemote } from './useRemote'

const panels=[
  ['layanan','Operasional',Clock3],['profil','Profil, lokasi dan jam buka',Store],
  ['jadwal','Jadwal harian',CalendarDays],['jeda','Jeda pesanan web',Timer],
  ['struk','Struk digital',ReceiptText],['aktivitas','Riwayat aktivitas',History],
  ['tarif','Pengiriman dan kemasan',Truck],['pembayaran','Pembayaran',CreditCard],
] as const
const labels={cash:'Tunai / COD',qris:'QRIS',transfer:'Transfer bank'}
type Payment=Settings['methods'][number]
type Props={settings:Settings;update:(s:Settings)=>void;logout:()=>void}

function PaymentFields({method:m,file,select}:{method:Payment;file:File|null;select:(file:File|null)=>void}) {
  const [draft,setDraft]=useState(m)
  const qr=useRemote(async ()=>{
    if (!m.qr_path || !client) return null
    const result=await client.storage.from('qris-demo').createSignedUrl(m.qr_path,120)
    if (result.error) throw result.error
    return result.data.signedUrl
  })
  return <>
    <label className="owner-check"><input name="enabled" type="checkbox" checked={draft.enabled}
      onChange={e=>setDraft({...draft,enabled:e.target.checked})}/>Aktifkan {labels[m.method]}</label>
    {m.method==='transfer' && ([
      ['bank_name','Nama bank'],['account_name','Atas nama'],['account_number','Nomor rekening'],
    ] as const).map(([key,label])=><label key={key}>{label}
      <input name={key} required={draft.enabled} value={draft[key] ?? ''}
        inputMode={key==='account_number'?'numeric':'text'} onChange={e=>setDraft({...draft,[key]:e.target.value})}/>
    </label>)}
    <div className="owner-note">
      <h3>Petunjuk pembayaran</h3>
      {m.method==='cash' && <p>Bayar di warung atau saat pesanan diterima.</p>}
      {m.method==='transfer' && <p>Transfer ke {draft.bank_name||'nama bank'} · {draft.account_number||'nomor rekening'} atas nama {draft.account_name||'nama pemilik'}.</p>}
      {m.method==='qris' && <>
        <p>Pastikan nama penerima pada QRIS sesuai dengan rekening warung.</p>
        {qr.error && <Retry error={qr.error} retry={qr.refresh}/>}
        <Picture title="QRIS" file={file} select={select} src={qr.data} qr/>
      </>}
      {!draft.enabled && <p>Metode ini tidak tampil saat checkout.</p>}
    </div>
  </>
}

function Rates({rates,change}:{rates:Settings['rates'];change:(r:Settings['rates'])=>void}) {
  const invalid=invalidRate(rates)
  const end=rates.at(-1)?.max_m ?? 0
  return <section>
    <h3>Tarif pengantaran</h3>
    <p className="owner-sub">Mulai dari 0 m. Batas terakhir menentukan radius maksimum.</p>
    {rates.map((r,i)=><fieldset className="owner-rates" key={i}>
      <legend>Rentang {i+1}</legend>
      {([['min_m','Dari (m)'],['max_m','Hingga (m)'],['fee','Tarif (Rp)']] as const).map(([key,label])=>
        <label key={key}>{label}<input type="number" min="0" required inputMode="numeric" value={Number.isNaN(r[key])?'':r[key]}
          onChange={e=>change(rates.map((item,index)=>index===i?{...r,[key]:e.target.valueAsNumber}:item))}/></label>)}
      <button type="button" className="owner-icon" disabled={rates.length===1} aria-label={'Hapus rentang '+(i+1)}
        onClick={()=>change(rates.filter((_,index)=>index!==i))}><Trash2 size={18}/></button>
      {invalid===i && <p className="owner-alert" role="alert">Periksa rentang ke-{i+1}. Mulai dari {rates[i-1]?.max_m||0} m tanpa celah atau tumpang tindih, lalu masukkan batas lebih besar dan tarif valid.</p>}
    </fieldset>)}
    <button type="button" disabled={invalid!==-1} className="owner-link"
      onClick={()=>change([...rates,{min_m:end,max_m:end+1000,fee:0}])}>Tambah rentang</button>
  </section>
}

function SettingsEditor({settings,update,section,title,close}:Omit<Props,'logout'> & {
  section:typeof panels[number][0];title:string;close:()=>void
}) {
  const [initial]=useState(settings)
  const {store:s,methods}=initial
  const [hours,schedule]=useState(s.hours??{})
  const [rates,setRates]=useState(initial.rates)
  const [file,setFile]=useState<File|null>(null)
  const [confirmed,confirm]=useState<number|null>(null)
  const [method,setMethod]=useState(methods[0])
  const save=useSave()

  async function submit(data:FormData) {
    const field=(key:string)=>String(data.get(key) ?? '').trim()
    let body:object
    let check=false
    if (section==='jadwal'){
      if(Object.values(hours).some(slot=>slot!=='off' && (slot.length!==11 || slot.slice(0,5)>=slot.slice(6)))) return save.setError('Periksa jam buka dan tutup.')
      check=true
      body={action:'calendar',hours}
    }else if(section==='jeda'){
      check=field('duration')!=='resume'
      body={action:'pause',duration:field('duration'),until:field('until'),reason:field('reason')}
    }else if(section==='struk') body={action:'receipt',thanks:field('thanks')}
    else if (section==='layanan') {
      const mode=field('mode')
      const delivery_enabled=data.has('delivery')
      check=(mode==='closed' && s.mode!=='closed') || (s.mode==='open' && mode==='scheduled') ||
        (s.delivery_enabled && !delivery_enabled)
      body={action:'operations',mode,busy:data.has('busy'),delivery_enabled,eta_minutes:Number(field('eta'))||null}
    } else if (section==='profil') {
      const lat=field('lat'),lng=field('lng')
      const opens_at=field('opens_at'),closes_at=field('closes_at')
      const whatsapp=field('whatsapp')||null
      if (!field('name')) return save.setError('Isi nama toko.')
      if (whatsapp && !phoneLink(whatsapp)) return save.setError('Periksa nomor WhatsApp. Gunakan awalan 08 atau 628.')
      if (!!lat!==!!lng || (!lat && s.delivery_enabled)) return save.setError('Lengkapi kedua koordinat atau nonaktifkan pengantaran terlebih dahulu.')
      if (opens_at>=closes_at) return save.setError('Jam tutup harus setelah jam buka.')
      check=s.mode==='scheduled' && s.open && (opens_at!==s.opens_at.slice(0,5) || closes_at!==s.closes_at.slice(0,5))
      body={action:'profile',name:field('name'),whatsapp,address:field('address')||null,opens_at,closes_at,
        lat:lat?Number(lat):null,lng:lng?Number(lng):null,logo_path:s.logo_path}
    } else if (section==='tarif') {
      if (invalidRate(rates)!==-1) return save.setError('Periksa kembali rentang tarif.')
      body={action:'shipping',min_food_qty:Number(field('minimum')),paper_bowl_fee:field('fee'),
        rates:rates.map(r=>({...r,fee:String(r.fee)}))}
    } else {
      const enabled=data.has('enabled')
      if (!method) return save.setError('Pilih metode pembayaran.')
      if (enabled && method.method==='qris' && !file && !method.qr_path) return save.setError('Unggah gambar QRIS.')
      if (enabled && method.method==='transfer' && ![field('bank_name'),field('account_name'),field('account_number')].every(Boolean))
        return save.setError('Lengkapi data rekening.')
      body={action:'payment',method:method.method,enabled,qr_path:file?await upload(file,true):method.qr_path,
        bank_name:field('bank_name')||null,account_name:field('account_name')||null,account_number:field('account_number')||null}
    }
    if (check) {
      const {active}=settingsSchema.parse(await admin('save_settings',{action:'read'}))
      if (active && confirmed!==active) return confirm(active)
    }
    if (section==='profil' && file) body={...body,logo_path:await upload(file)}
    update(settingsSchema.parse(await admin('save_settings',body)))
    void refreshCatalog()
    close()
    notify('Pengaturan disimpan')
  }

  if(section==='aktivitas')return <Panel title={title} close={close}><Activity/></Panel>
  return <Panel title={title} close={close} busy={save.busy}>
    <form className="owner-form" onChange={()=>{confirm(null);save.setError('')}} onSubmit={e=>{
      e.preventDefault()
      const data=new FormData(e.currentTarget)
      void save.run(()=>submit(data))
    }}>
      {section==='jadwal' && <CalendarFields store={s} hours={hours} change={schedule}/>}
      {section==='jeda' && <PauseFields store={s}/>}
      {section==='struk' && <>
        <p className="owner-sub">Logo, nama, alamat dan WhatsApp mengikuti profil toko.</p>
        <label>Pesan di akhir struk<textarea name="thanks" defaultValue={s.thanks??''} placeholder="Terima kasih!" maxLength={120}/></label>
      </>}
      {section==='layanan' && <>
        <label>Status toko<select name="mode" defaultValue={s.mode}>
          <option value="scheduled">Ikuti jadwal</option><option value="open">Buka manual</option><option value="closed">Tutup manual</option>
        </select></label>
        <label className="owner-check"><input type="checkbox" name="busy" defaultChecked={s.busy}/>Tampilkan status sedang ramai</label>
        <label>Estimasi persiapan (menit)<input name="eta" inputMode="numeric" type="number" min="1" placeholder="Opsional" defaultValue={s.eta_minutes ?? ''}/></label>
        <label className="owner-check"><input type="checkbox" name="delivery" disabled={s.lat===null} defaultChecked={s.delivery_enabled}/>Aktifkan pengantaran</label>
        {s.lat===null && <p className="owner-sub">Isi koordinat toko di Profil dan lokasi terlebih dahulu.</p>}
      </>}
      {section==='profil' && <>
        <label>Nama toko<input required name="name" defaultValue={s.name}/></label>
        <Picture title="Logo toko" src={productPhoto('',s.logo_path)} file={file} select={setFile}/>
        <label>WhatsApp<input type="tel" name="whatsapp" defaultValue={s.whatsapp ?? ''}/></label>
        <label>Alamat<textarea name="address" defaultValue={s.address ?? ''}/></label>
        <h3>Pin toko</h3>
        <ShopPin lat={s.lat} lng={s.lng}/>
        <h3>Jam operasional</h3>
        <div className="owner-pair">
          <label>Buka (WIB)<input required name="opens_at" type="time" defaultValue={s.opens_at.slice(0,5)}/></label>
          <label>Tutup (WIB)<input required name="closes_at" type="time" defaultValue={s.closes_at.slice(0,5)}/></label>
        </div>
      </>}
      {section==='tarif' && <>
        <label>Minimum porsi makanan untuk diantar<input required name="minimum" type="number" min="1" defaultValue={s.min_food_qty}/></label>
        <label>Paper bowl per porsi (Rp)<input required name="fee" type="number" min="0" max={Number.MAX_SAFE_INTEGER} defaultValue={s.paper_bowl_fee}/></label>
        <Rates rates={rates} change={setRates}/>
      </>}
      {section==='pembayaran' && method && <>
        <label>Metode pembayaran<select value={method.method} onChange={e=>{
          const choice=methods.find(m=>m.method===e.target.value)
          if (choice) {setMethod(choice);setFile(null)}
        }}>{methods.map(m=><option key={m.method} value={m.method}>{labels[m.method]} · {m.enabled?'Aktif':'Nonaktif'}</option>)}</select></label>
        <PaymentFields key={method.method} method={method} file={file} select={setFile}/>
        <p className="owner-sub">Simpan satu metode sebelum berpindah. Jika semua metode nonaktif, pelanggan tidak dapat checkout.</p>
      </>}
      {confirmed!==null && <p className="owner-note" role="alert">Masih ada {confirmed} pesanan aktif. Tetap layani pesanan tersebut setelah perubahan ini.</p>}
      <Actions {...save} cancel={close} label={confirmed!==null?'Ya, simpan':'Simpan perubahan'}/>
    </form>
  </Panel>
}

export function SettingsPage({settings,update,logout}:Props) {
  const {hash}=useLocation()
  const navigate=useNavigate()
  const panel=panels.find(([key])=>hash==='#'+key)
  const s=settings.store
  const summaries={
    layanan:(s.open?'Buka':'Tutup')+' · Pengantaran '+(s.delivery_enabled?'aktif':'nonaktif'),
    profil:s.name+' · '+s.opens_at.slice(0,5)+'–'+s.closes_at.slice(0,5)+' WIB',
    jadwal:'Jam per hari, libur dan tanggal khusus',
    jeda:s.pause_until && new Date(s.pause_until)>new Date()?'Jeda aktif · Kelola waktu':'30 menit, 1 jam atau sampai waktu tertentu',
    struk:s.thanks||'Terima kasih!',aktivitas:'Katalog, pengaturan dan transaksi',
    tarif:'Minimal '+s.min_food_qty+' porsi · '+settings.rates.length+' rentang tarif',
    pembayaran:settings.methods.filter(m=>m.enabled).map(m=>labels[m.method]).join(', ') || 'Tidak ada metode aktif',
  }
  return <>
    <title>Pengaturan · Mie Ayam Bakso Pak Dodo</title>
    <div className="owner-heading"><h1>Pengaturan</h1></div>
    <div className="owner-settings">
      {panels.map(([key,label,Icon])=><Link key={key} to={'#'+key} replace>
        <Icon/><div><h2>{label}</h2><p className="owner-sub">{summaries[key]}</p></div><ChevronRight/>
      </Link>)}
      <Button variant="ghost" onClick={logout}><LogOut/>Keluar</Button>
    </div>
    {panel && <SettingsEditor key={panel[0]} section={panel[0]} title={panel[1]} settings={settings}
      update={update} close={()=>navigate('/admin/settings',{replace:true})}/>}
  </>
}
