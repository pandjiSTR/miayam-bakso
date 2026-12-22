import { matchesMenu } from '../catalog/search'
import { notify } from '@/components/Feedback'
import { useState } from 'react'
import { Plus, Search, Soup } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatRupiah } from '@/lib/format'
import { chickenCategory, chickenOption, productPhoto } from '../catalog/catalog'
import { refreshCatalog } from '../catalog/useCatalog'
import { admin, upload } from './client'
import { adminCatalog, type Products } from './model'
import { Actions, Panel, Picture, Retry, useSave } from './shared'
import { useRemote } from './useRemote'

type Product = Products['products'][number]
type EditorProps = {catalog:Products;close:()=>void;done:()=>void}

function ProductEditor({catalog,product:p,close,done}:EditorProps & {product:Product|undefined}) {
  const save=useSave()
  const [file,setFile]=useState<File|null>(null)
  const [archive,setArchive]=useState(false)
  const [category,setCategory]=useState(p?.category_id ?? catalog.categories[0]?.id)
  const [name,setName]=useState(p?.name ?? '')
  const [price,setPrice]=useState(p?String(p.price):'')
  const [available,setAvailable]=useState(p?.available ?? true)
  const [required,setRequired]=useState(p?.noodle_choice_required ?? false)
  const [options,setOptions]=useState(new Map(p?.options.map(o=>[o.id,o.default_selected])))
  const group=catalog.categories.find(c=>c.id===category)
  const food=group?.kind==='food'
  const chicken=category===chickenCategory || group?.name.toLowerCase()==='mi ayam'
  const choices=chicken?catalog.options.filter(chickenOption):catalog.options
  const missing=food && !chicken && required && !choices.some(o=>options.has(o.id) && o.group_name==='noodle')
  const initial=choices.filter(o=>options.get(o.id)).map(o=>o.name)
  const photo=p && productPhoto(p.code,p.photo_path)
  return <Panel title={p?'Edit produk':'Tambah produk'} busy={save.busy} close={close}>
    {archive && p ? <div className="owner-form">
      <h3>Arsipkan {p.name}?</h3>
      <p>Produk akan hilang dari menu. Pesanan yang sudah masuk tetap tersimpan.</p>
      {save.error && <p role="alert" className="owner-alert">{save.error}</p>}
      <Button disabled={save.busy} onClick={()=>save.run(async()=>{
        await admin('save_catalog',{action:'archive',id:p.id})
        done()
      })}>Ya, arsipkan</Button>
      <Button disabled={save.busy} variant="ghost" onClick={()=>setArchive(false)}>Kembali</Button>
    </div> :
    <form className="owner-form" onSubmit={e=>{
      e.preventDefault()
      const data=new FormData(e.currentTarget)
      if (!name.trim() || !Number.isSafeInteger(Number(price)) || Number(price)<1 || missing) {
        save.setError('Periksa nama, harga dan pilihan mi.')
        return
      }
      void save.run(async()=>{
        await admin('save_catalog',{
          action:'product',id:p?.id,code:p?.code ?? crypto.randomUUID(),name:name.trim(),category_id:category,
          recommended:data.has('recommended'),position:Number(data.get('position')),price,available,description:String(data.get('description')).trim()||null,
          photo_path:file ? await upload(file) : p?.photo_path ?? null,
          noodle_choice_required:food && !chicken && required,
          options:food ? choices.filter(o=>options.has(o.id)).map(({id})=>({id,default_selected:options.get(id)})) : [],
        })
        done()
      })
    }}>
      <label>Kategori<select required value={category} onChange={e=>setCategory(e.target.value)}>
        {catalog.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
      </select></label>
      <label>Nama produk<input required value={name} onChange={e=>setName(e.target.value)}/></label>
      <label>Harga (Rp)<input required inputMode="numeric" value={price} onChange={e=>setPrice(e.target.value.replace(/\D/g,''))}/></label>
      <label>Deskripsi<textarea name="description" defaultValue={p?.description ?? ''}/></label>
      <Picture title="Foto produk" file={file} select={setFile} src={photo}/>
      <label className="owner-check"><input type="checkbox" checked={available} onChange={e=>setAvailable(e.target.checked)}/>Tersedia</label>
      <label>Urutan dalam kategori<input name="position" type="number" min="0" max="9999" required defaultValue={p?.position??0}/></label>
      <label className="owner-check"><input name="recommended" type="checkbox" defaultChecked={p?.recommended}/>Rekomendasi warung</label>
      <p className="owner-sub">Urutan kecil tampil lebih dulu. Terlaris dihitung dari penjualan dan diutamakan jika kedua label aktif.</p>
      {food && <section>
        <h3>Isian per porsi</h3>
        {!chicken && <label className="owner-check"><input type="checkbox" checked={required} onChange={e=>setRequired(e.target.checked)}/>Wajib memilih dengan atau tanpa mi</label>}
        {missing && <p role="alert" className="owner-alert">Sediakan minimal satu jenis mi.</p>}
        {choices.map(o=><div key={o.id} className="owner-row">
          <label className="owner-check"><input type="checkbox" checked={options.has(o.id)}
            onChange={e=>{const next=new Map(options)
              if (e.target.checked) next.set(o.id,false)
              else next.delete(o.id)
              setOptions(next)
            }}/>{o.name}</label>
          <label className="owner-check"><input type="checkbox" disabled={!options.has(o.id)} checked={options.get(o.id) ?? false}
            aria-label={o.name+' sebagai isian awal'} onChange={e=>setOptions(new Map(options).set(o.id,e.target.checked))}/>Awal</label>
        </div>)}
      </section>}
      <section className="owner-note">
        <h3>Pratinjau menu</h3><div className="owner-row"><strong>{name||'Nama produk'}</strong>
          {price && Number.isSafeInteger(Number(price)) && <strong>{formatRupiah(Number(price))}</strong>}</div>
        <p>{available?'Tersedia':'Habis'}{food && initial.length>0 && ' · '+initial.join(', ')}</p>
      </section>
      {p && <button type="button" className="owner-link" disabled={save.busy} onClick={()=>setArchive(true)}>Arsipkan produk</button>}
      <Actions {...save} cancel={close}/>
    </form>}
  </Panel>
}

function GroupEditor({catalog,close,done,category}:EditorProps & {category:boolean}) {
  const [id,setId]=useState('')
  const save=useSave()
  const items=category?catalog.categories:catalog.options
  const current=items.find(c=>c.id===id)
  const label=category?'kategori':'isian'
  return <Panel title={'Kelola '+label} close={close} busy={save.busy}>
    <label className="owner-form">Pilih {label}<select value={id} onChange={e=>setId(e.target.value)}>
      <option value="">Tambah {label}</option>
      {items.map(o=><option key={o.id} value={o.id}>{o.name}</option>)}
    </select></label>
    <form key={id} className="owner-form" onSubmit={e=>{
      e.preventDefault()
      const data=new FormData(e.currentTarget)
      const name=String(data.get('name')).trim()
      if (!name || items.some(c=>c.id!==id && c.name.toLowerCase()===name.toLowerCase())) {
        save.setError('Masukkan nama yang belum digunakan.')
        return
      }
      void save.run(async()=>{
        await admin('save_catalog',{id:id||undefined,name,...(category?
          {action:'category',kind:data.get('kind'),sort_order:Number(data.get('sort'))}:
          {action:'option',group_name:data.get('group')})})
        done()
      })
    }}>
      <label>Nama {label}<input name="name" required defaultValue={current?.name}/></label>
      {category ? <>
        <label>Jenis<select name="kind" defaultValue={current && 'kind' in current?current.kind:'food'}>
          <option value="food">Makanan</option><option value="drink">Minuman</option>
        </select></label>
        <label>Urutan<input type="number" required name="sort" defaultValue={current && 'sort_order' in current?current.sort_order:items.length+1}/></label>
      </>:<label>Kelompok<select name="group" defaultValue={current && 'group_name' in current?current.group_name:'garnish'}>
        <option disabled={!!current && 'group_name' in current && current.group_name!=='garnish'} value="garnish">Pelengkap</option>
        <option disabled={!!current && 'group_name' in current && current.group_name!=='noodle'} value="noodle">Jenis mi</option>
      </select></label>}
      <Actions {...save} cancel={close}/>
    </form>
  </Panel>
}

function ProductRow({product:p,edit,refresh}:{product:Product;edit:()=>void;refresh:()=>void}) {
  const save=useSave()
  const photo=productPhoto(p.code,p.photo_path)
  function toggle(){
    void save.run(async()=>{
      await admin('save_catalog',{action:'availability',id:p.id,available:!p.available})
      notify(p.available?'Produk ditandai habis':'Produk tersedia kembali')
      refresh()
    })
  }
  return <li>
    <div className="owner-row">
      <button className="product-edit" aria-label={'Edit '+p.name} onClick={edit}>
        {photo ? <img src={photo} loading="lazy" alt=""/>:<Soup/>}
        <span><strong>{p.name}</strong>{formatRupiah(p.price)}
          {(p.bestseller||p.recommended) && <small>{p.bestseller?'Terlaris otomatis':'Rekomendasi'}</small>}
        </span>
      </button>
      <button className="owner-stock" role="switch" aria-label={'Ketersediaan '+p.name} aria-checked={p.available}
        disabled={save.busy} onClick={toggle}><i/>{save.busy?'Menyimpan…':p.available?'Tersedia':'Habis'}</button>
    </div>
    {save.error && <Retry error={save.error} retry={toggle}/>}
  </li>
}

export function ProductsPage() {
  const {data,error,refresh}=useRemote(async signal=>adminCatalog.parse(await admin('save_catalog',{action:'read'},signal)))
  const [search,setSearch]=useState('')
  const [category,choose]=useState('')
  const [stock,setStock]=useState('')
  const [batch,enable]=useState(false)
  const [ids,check]=useState<string[]>([])
  const save=useSave()
  const filtered=data?.products.filter(p=>(!category || p.category_id===category) &&
    (!stock||p.available===(stock==='yes')) && matchesMenu(p.name,search)) ?? []
  const selected=filtered.filter(p=>ids.includes(p.id))
  function bulk(rows:Product[],available:boolean){
    if(!rows.length || !window.confirm('Tandai '+rows.length+' produk '+(available?'tersedia':'habis')+'? '+rows.map(p=>p.name).join(', ')))return
    void save.run(async()=>{
      await admin('save_catalog',{action:'bulk',ids:rows.map(p=>p.id),available})
      check([]);enable(false);reload();notify('Stok diperbarui')
    })
  }
  const [edit,select]=useState<Product|'new'|'category'|'option'|null>(null)
  const close=()=>select(null)
  const reload=()=>{ refresh();void refreshCatalog() }
  const editor=data && {catalog:data,close,done:()=>{close();reload();notify('Katalog diperbarui')}}
  return <>
    <title>Produk · Mie Ayam Bakso Pak Dodo</title>
    <div className="owner-heading"><h1>Produk</h1><Button disabled={!data} onClick={()=>select('new')}><Plus/>Tambah produk</Button></div>
    {error && <Retry error={error} retry={refresh}/>}
    {!data && !error && <p role="status" className="loading-bar">Memuat produk…</p>}
    {data && <>
      <div className="catalog-tools">
        <button onClick={()=>select('category')}>Kelola kategori</button>
        <button onClick={()=>select('option')}>Kelola isian</button>
        <a target="_blank" rel="noreferrer" href="/#menu" aria-label="Pratinjau pelanggan">Pratinjau ↗</a>
      </div>
      <div className="catalog-filters">
        <label className="owner-search"><Search size={20} aria-hidden="true"/>
          <input type="search" aria-label="Cari produk" placeholder="Cari produk…" value={search} onChange={e=>setSearch(e.target.value)}/>
        </label>
        <select className="category-select" aria-label="Filter kategori" value={category} onChange={e=>choose(e.target.value)}>
          <option value="">Semua kategori</option>
          {data.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Filter stok" className="category-select" value={stock} onChange={e=>setStock(e.target.value)}>
          <option value="">Semua stok</option><option value="yes">Tersedia</option><option value="no">Habis</option></select>
      </div>
      <div className="catalog-actions">
        <p role="status">{filtered.length} produk</p>
        <button className="owner-link" aria-pressed={batch} onClick={()=>{enable(!batch);check([])}}>{batch?'Batal pilih':'Pilih beberapa'}</button>
        <button className="owner-link" disabled={save.busy || data.products.every(p=>p.available)} onClick={()=>bulk(data.products,true)}>Sediakan semua</button>
      </div>
      {batch && <div className="owner-note flex flex-wrap items-center gap-x-5">
        <button className="owner-link" onClick={()=>check(filtered.map(p=>p.id))}>Pilih semua hasil</button>
        <button className="owner-link" disabled={!selected.length||save.busy} onClick={()=>bulk(selected,true)}>Tersedia ({selected.length})</button>
        <button className="owner-link" disabled={!selected.length||save.busy} onClick={()=>bulk(selected,false)}>Habis ({selected.length})</button>
      </div>}
      {save.error && <p className="owner-alert" role="alert">{save.error}</p>}
      {!filtered.length && <section className="owner-empty"><Search/><h2>Produk tidak ditemukan</h2>
        <button className="owner-link" onClick={()=>{setSearch('');choose('');setStock('')}}>Hapus filter</button></section>}
      <div className="product-groups">
        {data.categories.filter(c=>filtered.some(p=>p.category_id===c.id)).map(c=><section key={c.id}>
          <h2>{c.name}</h2>
          <ul>{filtered.filter(p=>p.category_id===c.id).map(p=>
            batch?<li key={p.id}><label className="owner-check min-h-14"><input type="checkbox" checked={ids.includes(p.id)}
              onChange={e=>check(e.target.checked?[...ids,p.id]:ids.filter(id=>id!==p.id))}/>{p.name} · {p.available?'Tersedia':'Habis'}</label></li>:
            <ProductRow key={p.id} product={p} edit={()=>select(p)} refresh={reload}/>)}</ul>
        </section>)}
      </div>
    </>}
    {editor && edit && (edit==='category'||edit==='option' ? <GroupEditor {...editor} category={edit==='category'}/> :
      <ProductEditor {...editor} product={edit==='new'?undefined:edit}/>)}
  </>
}
