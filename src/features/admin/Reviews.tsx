import {useState} from 'react'
import {Link} from 'react-router'
import {z} from 'zod'
import {formatDateWib} from '@/lib/format'
import {Button} from '@/components/ui/button'
import {admin,message} from './client'
import {Retry} from './shared'
import {useRemote} from './useRemote'

const review=z.object({order_id:z.uuid(),number:z.string(),at:z.iso.datetime({offset:true}),
  rating:z.int().min(1).max(5),body:z.string(),follow:z.boolean(),reply:z.string().nullable()})

function ReviewRow({item,reload}:{item:z.infer<typeof review>;reload:()=>void}){
  const [draft,setDraft]=useState(item.reply??'')
  const [busy,wait]=useState(false)
  const [error,fail]=useState('')
  async function save(kind:'reply'|'follow'){
    wait(true)
    fail('')
    try{
      const patch=kind==='reply'?{reply:draft.trim()}:{follow:!item.follow}
      z.object({saved:z.literal(true)}).parse(await admin('admin_message',{kind,order_id:item.order_id,...patch}))
      setDraft(draft.trim())
      reload()
    }catch(e){fail(message(e))}
    finally{wait(false)}
  }
  return <li className="review-row">
    <div className="owner-row"><strong>#{item.number} · {formatDateWib(new Date(item.at))}</strong><b>★ {item.rating}/5</b></div>
    <p>{item.body||'Penilaian tanpa komentar'}</p>
    <button className="owner-link" disabled={busy} aria-pressed={item.follow} onClick={()=>save('follow')}>
      {item.follow?'✓ Perlu tindak lanjut':'Tandai untuk ditindaklanjuti'}</button>
    {item.reply && <blockquote className="shop-answer"><strong>Balasan warung</strong><p>{item.reply}</p></blockquote>}
    <details><summary>{item.reply?'Ubah balasan':'Balas ulasan'}</summary>
      <label>Balasan publik<textarea rows={3} value={draft} disabled={busy} maxLength={500} onChange={e=>setDraft(e.target.value)}/></label>
      <p className="owner-sub">Tampil di Info Toko. Jangan sertakan identitas atau nomor pesanan.</p>
      <Button disabled={busy||!draft.trim()||item.reply===draft.trim()} onClick={()=>save('reply')}>Terbitkan balasan</Button>
    </details>
    {error && <p role="alert">{error}</p>}
  </li>
}

export default function Reviews({version}:{version:number}){
  const {data,error,refresh}=useRemote(async signal=>z.array(review).parse(await admin('admin_message',{kind:'reviews'},signal)),version)
  const [stars,filter]=useState('')
  const [follow,toggle]=useState(false)
  const rows=data?.filter(v=>(!stars||v.rating===Number(stars))&&(!follow||v.follow))
  return <div className="review-page">
    <title>Ulasan pelanggan · Pak Dodo</title>
    <Link to="/admin/overview" className="owner-link">Kembali ke ringkasan</Link>
    <h1>Ulasan pelanggan</h1>
    {error && <Retry error={error} retry={refresh}/>}
    {!data&&!error && <p role="status">Memuat ulasan…</p>}
    {data && (data.length===0 ? <p className="owner-note mt-4" role="status">Belum ada ulasan. Pelanggan bisa memberi penilaian setelah pesanan selesai.</p> : <>
      <p className="review-stats">★ {(data.reduce((n,r)=>n+r.rating,0)/data.length).toLocaleString('id-ID',{maximumFractionDigits:1})} dari 5 · {data.length} ulasan · {data.filter(r=>r.follow).length} perlu tindak lanjut</p>
      <div className="owner-row flex-wrap"><select aria-label="Nilai ulasan" className="category-select" value={stars} onChange={e=>filter(e.target.value)}>
        <option value="">Semua nilai</option>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} bintang</option>)}</select>
        <label className="owner-check"><input type="checkbox" checked={follow} onChange={()=>toggle(!follow)}/>Perlu tindak lanjut</label></div>
      {!rows?.length && <p role="status">Tidak ada ulasan sesuai filter.</p>}
      <ul>{rows?.map(r=><ReviewRow key={r.order_id} item={r} reload={refresh}/>)}</ul>
    </>)}
  </div>
}
