import { useEffect,useState } from 'react'
import { useStore } from 'zustand'
import { Check, Minus, Plus, Search, ShoppingBag, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { api, ApiError } from '@/lib/warung'
import { formatRupiah as rp } from '@/lib/format'
import { addLine, initialLine, lineError, linePrice, mergeLines, switchPackaging, type Line } from '../cart/line'
import { fieldErrors, initialDestination, lineDescription } from '../cart/estimate'
import { WrapDialog } from '../cart/Packaging'
import { FoodFields } from '../catalog/ProductDetail'
import { ProductPhoto } from '../catalog/ProductPhoto'
import { parseCatalog, type Catalog, type Product } from '../catalog/catalog'
import { refreshCatalog } from '../catalog/useCatalog'
import { repeatLines } from '../orders/reorder'
import { recoverDraft } from '../checkout/request'
import { admin, message } from './client'
import { matchesMenu } from '../catalog/search'
import { CashInput } from './CashInput'
import { OrderPanel } from './Orders'
import { Panel, Retry } from './shared'
import { useRemote } from './useRemote'
import { buildSale, canPay, newSale, reconcileLines, resultSchema, saleTotal, type Register, type RegisterSession } from './register'
import './pos.css'

const methods={cash:'Tunai',qris:'QRIS',transfer:'Transfer'}
type Edit={line:Line;index?:number}
type Props={session:RegisterSession;refresh:()=>void;version:number}

function Quantity({line,update}:{line:Line;update:(l:Line)=>void}) {
  return <div className="quantity">
    <button type="button" aria-label="Kurangi jumlah" disabled={line.qty<=1}
      onClick={()=>update({...line,qty:line.qty-1})}><Minus size={16}/></button>
    <output aria-label="Jumlah">{line.qty}</output>
    <button type="button" aria-label="Tambah jumlah" onClick={()=>update({...line,qty:line.qty+1})}><Plus size={16}/></button>
  </div>
}

function EditLine({edit,close,commit}:{edit:Edit;close:()=>void;commit:(line:Line)=>void}) {
  const [line,update]=useState(()=>({
    ...edit.line,options:edit.line.options.filter(name=>edit.line.product.options.some(o=>o.name===name)),
    noodleChoice:edit.line.product.noodle_choice_required?edit.line.noodleChoice:null,
  }))
  return <Panel title={line.product.name} close={close}>
    <div className="pos-edit">
      {line.product.kind==='food' && <FoodFields line={line} update={update}/>}
      <div className="owner-row"><strong>Jumlah</strong><Quantity line={line} update={update}/></div>
    </div>
    <div className="editor-actions owner-row">
      <Button variant="ghost" onClick={close}>Batal</Button>
      <Button disabled={!!lineError(line)} onClick={()=>commit({...line,note:line.note.trim()})}>
        {edit.index===undefined?'Tambah':'Simpan'} · {rp(linePrice(line))}
      </Button>
    </div>
  </Panel>
}

function WebPayment({version,refresh}:{version:number;refresh:()=>void}) {
  const [number,setNumber]=useState('')
  const [target,select]=useState('')
  const [result,setResult]=useState('')
  return <>
    <form className="owner-form pos-lookup" onSubmit={e=>{
      e.preventDefault()
      setResult('')
      select(number.trim().replace(/^#/,''))
    }}>
      <label>Nomor pesanan web<input inputMode="numeric" required value={number} autoComplete="off"
        onChange={e=>{setNumber(e.target.value.replace(/\D/g,''));setResult('')}}/></label>
      <Button type="submit"><Search/>Cari pesanan</Button>
      {result && <p className="owner-note" role="status">{result}</p>}
    </form>
    {target && <OrderPanel mode="payment" number={target} version={version} close={()=>select('')} done={o=>{
      setResult('Pesanan #'+o.order_no+(o.payment_status==='paid'?' sudah lunas · '+rp(o.total)+
        (o.change===null?'':' · Kembalian '+rp(o.change)):' dikembalikan ke Belum dibayar.'))
      select('')
      refresh()
    }}/>}
  </>
}

export default function Pos({session,refresh,version}:Props) {
  const [haptic,vibrate]=useState(false)
  const [web,setWeb]=useState(false)
  const {store}=session
  const draft=useStore(store)
  const {data,error,refresh:reload}=useRemote(async signal=>parseCatalog(await api('get_catalog',{},undefined,signal)))
  const {pending,busy,result}=draft
  const [repeatError,explain]=useState('')
  useEffect(()=>{
    if(!draft.lines.length || pending) return
    function warn(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true}
    window.addEventListener('beforeunload',warn)
    return ()=>window.removeEventListener('beforeunload',warn)
  },[draft.lines,pending])

  async function submit(sale:Register) {
    if(store.getState().busy) return
    const request=pending ?? buildSale(sale)
    try {session.remember(request)}
    catch {store.setState({error:'Izinkan penyimpanan sesi untuk mencegah transaksi ganda.'});return}
    store.setState({pending:request,busy:true,error:''})
    try {
      const completed=resultSchema.parse(await admin('create_pos_sale',request))
      session.forget()
      store.setState({...newSale(),result:completed})
      if(haptic){try{navigator.vibrate?.(65)}catch{ /* Getaran bersifat opsional. */ }}
      refresh()
      void refreshCatalog()
    } catch(e) {
      if(e instanceof ApiError && [400,409].includes(e.status)) {
        session.forget()
        const recovered=!sale.lines.length?recoverDraft({body:request},data??{products:[]}):null
        store.setState({
          pending:null,busy:false,error:message(e),confirmed:false,
          ...(recovered?{lines:recovered.lines,service:request.service,method:request.method,
            cash:request.cash_received??'',...recovered.contact}:{}),
        })
        reload()
      } else store.setState({busy:false,error:'Hasil belum diketahui. Coba lagi dengan transaksi yang sama.'})
    }
  }

  return <>
    <title>Kasir · Mie Ayam Bakso Pak Dodo</title>
    <div className="owner-heading"><h1>Kasir</h1>{typeof navigator.vibrate==='function' && <label className="owner-check pos-haptic"><input type="checkbox" checked={haptic} onChange={e=>vibrate(e.target.checked)}/>Getar saat berhasil</label>}</div>
    <div className="owner-tabs" role="group" aria-label="Sumber transaksi">
      <button aria-pressed={!web} onClick={()=>setWeb(false)}>{result?'Hasil transaksi':pending?'Transaksi tertunda':'Transaksi baru'}</button>
      <button aria-pressed={web} onClick={()=>setWeb(true)}>Bayar pesanan web</button>
    </div>
    {web ? <WebPayment version={version} refresh={refresh}/> :
    result ? <section className="pos-result" aria-live="polite">
      <Check aria-hidden="true"/>
      <div>
        <h2>Transaksi #{result.order_no} selesai</h2>
        <p>{methods[result.method]} · Lunas</p>
      </div>
      <dl>
        <div><dt>Total</dt><dd>{rp(result.total)}</dd></div>
        {result.change!==null && <div className="pos-change"><dt>Kembalian</dt><dd>{rp(result.change)}</dd></div>}
      </dl>
      <Button onClick={()=>{explain('');store.setState(newSale());reload()}}>Transaksi baru</Button>
      <button className="owner-link" onClick={async()=>{
        explain('')
        try{
          const latest=parseCatalog(await api('get_catalog'))
          if(store.getState().result!==result) return
          const copy=repeatLines(result,latest)
          if(!copy.lines)return explain(copy.error)
          store.setState({...newSale(),lines:copy.lines,service:result.service==='pickup'?'pickup':'dine_in'})
          reload()
        }catch{explain('Menu belum bisa dimuat. Coba lagi.')}
      }}>Ulangi sebagai draf</button>
      {repeatError && <p role="alert">{repeatError}</p>}
    </section> : pending ? <section className="pos-result">
      <h2>{busy?'Menyimpan transaksi…':'Periksa transaksi terakhir'}</h2>
      <p>{methods[pending.method]} · {rp(Number(pending.total))}</p>
      {pending.cash_received && <p>Uang diterima {rp(Number(pending.cash_received))}</p>}
      {!busy && <Retry error={draft.error||'Hasil transaksi sebelumnya belum diketahui.'} retry={()=>submit(draft)}/>}
    </section> : <>
      {error && <Retry error={error} retry={reload}/>}
      {draft.error && <p className="owner-alert" role="alert">{draft.error} Periksa pesanan sebelum menyimpan kembali.</p>}
      {!data && !error && <p role="status" className="mt-6">Memuat menu…</p>}
      {data && <Sale catalog={data} draft={draft} update={store.setState} submit={submit}/>}
    </>}
  </>
}

function Sale({catalog,draft,update,submit}:{
  catalog:Catalog;draft:Register;update:(patch:Partial<Register>)=>void;submit:(sale:Register)=>void
}) {
  const [category,choose]=useState('Semua')
  const [term,search]=useState('')
  const [wrapping,setWrapping]=useState(false)
  const [edit,setEdit]=useState<Edit|null>(null)
  const [cart,showCart]=useState(false)
  const [clear,askClear]=useState(false)
  const lines=reconcileLines(draft.lines,catalog)
  const {service,method,cash,confirmed}=draft
  const total=saleTotal(lines)
  const revised=lines.some((l,i)=>linePrice(l)!==linePrice(draft.lines[i] ?? l))
  const phoneError=fieldErrors('dine_in',draft,initialDestination()).phone
  const valid=canPay({...draft,lines}) && !phoneError && !revised && catalog.methods.includes(method)
  useEffect(()=>{
    function keys(e:KeyboardEvent){
      if(e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || edit || wrapping || clear) return
      if(e.key==='F2' && !cart){
        e.preventDefault()
        document.querySelector<HTMLInputElement>('.pos-menu input[type=search]')?.focus()
      }
      if(e.key==='F4' && lines.length){
        e.preventDefault()
        if(!matchMedia('(min-width:1040px)').matches && !cart) showCart(true)
        else document.querySelector<HTMLElement>('.cash-input input, .pos-checkout:not(:disabled)')?.focus()
      }
    }
    window.addEventListener('keydown',keys)
    return ()=>window.removeEventListener('keydown',keys)
  },[cart,edit,wrapping,clear,lines.length])
  function change(patch:Partial<Register>) {update({...patch,error:'',confirmed:false})}
  function replace(index:number,line:Line|null) {
    const items=lines.slice()
    if(line) items[index]=line
    else items.splice(index,1)
    change({lines:mergeLines(items)})
  }
  function add(product:Product) {
    const line=initialLine(product,service)
    if(lineError(line)) setEdit({line})
    else change({lines:addLine(lines,line)})
  }
  const basket=<div className="pos-basket">
    <div className="owner-row">
      <h2>Pesanan · {lines.reduce((n,l)=>n+l.qty,0)}</h2>
      {!!lines.length && <button className="owner-link" onClick={()=>askClear(true)}>Kosongkan</button>}
    </div>
    {!lines.length ? <p className="owner-sub">Pilih menu untuk mulai mencatat pesanan.</p> : <>
      <ul>{lines.map((l,i)=><li key={i}>
        <div className="owner-row"><strong>{l.product.name}</strong><strong>{rp(linePrice(l))}</strong></div>
        {lineDescription(l) && <p className="owner-sub">{lineDescription(l)}</p>}
        {l.note && <p>Catatan · {l.note}</p>}
        {lineError(l) && <p className="owner-alert">{lineError(l)}</p>}
        <div className="owner-row">
          <Quantity line={l} update={line=>replace(i,line)}/>
          <button className="owner-link" disabled={!l.product.available} onClick={()=>setEdit({line:l,index:i})}>Ubah</button>
          <button className="owner-icon" aria-label={'Hapus '+l.product.name} onClick={()=>lines.length===1?askClear(true):replace(i,null)}><Trash2 size={18}/></button>
        </div>
        {l.product.kind==='food' && l.product.available &&
          <button className="owner-link" onClick={()=>setEdit({line:{...l,qty:1}})}>Tambah dengan isian berbeda</button>}
      </li>)}</ul>
      <details className="owner-form"><summary>Identitas pembeli (opsional)</summary>
        <label>Nama<input value={draft.name} onChange={e=>update({name:e.target.value})}/></label>
        <label>Nomor HP (opsional)<input type="tel" value={draft.phone} onChange={e=>update({phone:e.target.value})}/></label>
      </details>
      {phoneError && <p role="alert" className="owner-alert">{phoneError}</p>}
      <div className="owner-row pos-total">Total <strong>{rp(total)}</strong></div>
      {revised && <div className="owner-alert" role="alert">Harga berubah. Periksa total terbaru.
        <button className="owner-link" onClick={()=>change({lines})}>Setujui harga</button></div>}
      <section className="owner-form">
        <h3>Metode pembayaran</h3>
        <div className="pos-choices" role="group" aria-label="Metode pembayaran">
          {(['cash','qris','transfer'] as const).map(m=><button key={m} aria-pressed={method===m}
            disabled={!catalog.methods.includes(m)} onClick={()=>change({method:m})}>{methods[m]}</button>)}
        </div>
        {!catalog.methods.includes(method)?<p className="owner-alert">Pilih metode aktif atau periksa Pengaturan.</p> :
          method==='cash'?<CashInput total={total} cash={cash} change={cash=>update({cash})}/> :
          <label className="owner-check"><input type="checkbox" checked={confirmed}
            onChange={e=>update({confirmed:e.target.checked})}/>Saya sudah memeriksa dan menerima {rp(total)} melalui {methods[method]}.</label>}

        <Button className="pos-checkout" disabled={!valid} onClick={()=>submit({...draft,lines})}>Simpan transaksi</Button>
      </section>
    </>}
  </div>

  return <div className="pos-layout">
    <div className="pos-menu">
      <p className="owner-sub pos-keys mb-3">F2 · Cari menu | F4 · Pembayaran</p>
      <div className="pos-choices" role="group" aria-label="Layanan kasir">
        {(['dine_in','pickup'] as const).map(s=><button key={s} aria-pressed={s===service} onClick={()=>{
          if(s===service) return
          if(s==='pickup' && lines.some(l=>l.product.kind==='food')) setWrapping(true)
          else change({service:s,lines:switchPackaging(lines,s)})
        }}>{s==='dine_in'?'Di tempat':'Bungkus'}</button>)}
      </div>
      <label className="owner-search mt-4"><Search size={18}/><input type="search" aria-label="Cari menu kasir" placeholder="Cari menu…" value={term} onChange={e=>search(e.target.value)}/></label>
      <div className="owner-tabs pos-categories" role="group" aria-label="Kategori menu">
        {catalog.categories.map(c=><button key={c} aria-pressed={category===c} onClick={()=>choose(c)}>{c}</button>)}
      </div>
      <ul className="pos-products">
        {catalog.products.filter(p=>(category==='Semua'||category===p.category) && matchesMenu(p.name,term)).map(p=><li key={p.id}>
          <button aria-label={'Tambah '+p.name} disabled={!p.available} onClick={()=>add(p)}>
            <span className="pos-photo"><ProductPhoto product={p}/></span>
            <strong>{p.name}</strong><span>{p.available?rp(p.price):'Habis'}</span>
            {p.available && <Plus size={19}/>}
          </button>
        </li>)}
      </ul>
      {term && !catalog.products.some(p=>(category==='Semua'||category===p.category) && matchesMenu(p.name,term)) &&
        <p role="status">Tidak ada hasil. <button className="owner-link" onClick={()=>search('')}>Hapus pencarian</button></p>}
      {!catalog.products.length && <p>Belum ada produk. Tambahkan melalui Produk.</p>}
    </div>
    {!cart && <aside className="pos-side">{basket}</aside>}
    {!!lines.length && <div className="pos-dock"><Button onClick={()=>showCart(true)}>
      <ShoppingBag/>Lihat pesanan · {rp(total)}
    </Button></div>}
    {cart && <Panel title={service==='pickup'?'Bungkus':'Di tempat'} close={()=>showCart(false)}>{basket}</Panel>}
    {wrapping && <WrapDialog qty={lines.reduce((n,l)=>n+(l.product.kind==='food'?l.qty:0),0)}
      fee={lines.find(l=>l.product.kind==='food')?.product.paperBowlFee??0} close={()=>setWrapping(false)}
      apply={choice=>{change({service:'pickup',lines:switchPackaging(lines,'pickup',choice)});setWrapping(false)}}/>}
    {edit && <EditLine edit={edit} close={()=>setEdit(null)} commit={line=>{
      if(edit.index===undefined) change({lines:addLine(lines,line)})
      else replace(edit.index,line)
      setEdit(null)
    }}/>}
    {clear && <Panel title="Kosongkan pesanan?" close={()=>askClear(false)}>
      <p>Semua item dan nominal pembayaran draf ini akan dihapus.</p>
      <Button onClick={()=>{update(newSale());askClear(false);showCart(false)}}>Ya, kosongkan</Button>
      <Button variant="ghost" onClick={()=>askClear(false)}>Batal</Button>
    </Panel>}
  </div>
}
