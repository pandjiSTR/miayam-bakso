import { useLayoutEffect, useRef, useState } from 'react'
import { Utensils } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatRupiah } from '@/lib/format'
import { cutleryPrice, type Wrap } from './line'
import './packaging.css'

type Choice = { packaging: Wrap['packaging'] | null; cutlery: boolean }
type Props = { fee: number; qty: number }

export function Packaging({fee,qty,value,change}:Props & {value:Choice;change:(choice:Choice)=>void}) {
  return <fieldset className="wrap-options">
    <legend>Pilih kemasan <small>Wajib</small></legend>
    <div>
      {(['plastic','paper_bowl'] as const).map(kind=>
        <label key={kind}>
          <input type="radio" name="kemasan" required checked={value.packaging===kind}
            onChange={()=>change({...value,packaging:kind})}/>
          <span>{kind==='plastic'?'Plastik':'Paper bowl'}
            <small>{kind==='plastic'||!fee?'Gratis':'+'+formatRupiah(fee)+'/porsi'}</small>
          </span>
        </label>)}
    </div>
    <label>
      <input type="checkbox" checked={value.cutlery} onChange={e=>change({...value,cutlery:e.target.checked})}/>
      <Utensils size={16} aria-hidden="true"/>
      <span>Alat makan<small>1 set per porsi</small></span>
      <strong>+{formatRupiah(cutleryPrice*qty)}{qty>1 && <small>{qty} set</small>}</strong>
    </label>
  </fieldset>
}

export function WrapDialog({qty,fee,apply,close}:Props & {apply:(choice:Wrap)=>void;close:()=>void}) {
  const [choice,change]=useState<Choice>({packaging:null,cutlery:false})
  const ref=useRef<HTMLDialogElement>(null)
  useLayoutEffect(()=>{
    const node=ref.current
    node?.showModal()
    return ()=>node?.close()
  },[])
  return <dialog ref={ref} className="wrap-dialog" aria-labelledby="wrap-title" onCancel={close}>
    <h2 id="wrap-title">Bungkus {qty} porsi</h2>
    <Packaging value={choice} change={change} qty={qty} fee={fee}/>
    <footer>
      <Button variant="ghost" onClick={close}>Batal</Button>
      <Button disabled={!choice.packaging} onClick={()=>{
        if(choice.packaging) apply({packaging:choice.packaging,cutlery:choice.cutlery})
      }}>Gunakan kemasan</Button>
    </footer>
  </dialog>
}
