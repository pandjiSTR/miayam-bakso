import { z } from 'zod'
import { endpoint, money } from '../../lib/warung.ts'
import type { Product } from '../catalog/catalog.ts'
import { mergeLines, type Service, type Line } from './line.ts'

const key='pak-dodo.cart.'+endpoint
const schema=z.object({
  service:z.enum(['dine_in','pickup','delivery']),reviewPackaging:z.boolean().optional(),revised:z.boolean(),
  lines:z.array(z.object({
    id:z.uuid(),price:money,fee:money,qty:z.int().positive().max(9999),
    options:z.array(z.string().max(100)).max(50),noodleChoice:z.enum(['with','without']).nullable(),
    packaging:z.enum(['none','plastic','paper_bowl']).nullable(),cutlery:z.boolean().default(false),
  })).max(200),
})
type Draft={service:Service;revised:boolean;lines:Line[]}
export function encodeCart(draft:Draft){
  const lines=draft.lines.map(({product,qty,options,noodleChoice,packaging,cutlery})=>({
      id:product.id,price:String(product.price),fee:String(product.paperBowlFee),qty,options,noodleChoice,packaging,cutlery,
    }))
  return JSON.stringify({service:draft.service,revised:draft.revised,lines})
}
export function saveCart(draft:Draft) {
  try{
    if(!draft.lines.length) return localStorage.removeItem(key)
    localStorage.setItem(key,encodeCart(draft))
  }catch{ /* Tetap gunakan keranjang di memori bila akses dibatasi. */ }
}
export function restoreCart(products:Product[]):Draft|undefined {
  try{return decodeCart(localStorage.getItem(key),products)}catch{return}
}
export function decodeCart(raw:string|null,products:Product[]):Draft|undefined{
  try{
    if(!raw) return
    const data=schema.parse(JSON.parse(raw))
    let revised=data.revised
    const lines:Line[]=[]
    for(const {id,price,fee,...item} of data.lines){
      const product=products.find(p=>p.id===id)
      if(!product){revised=true;continue}
      if(price!==product.price || fee!==product.paperBowlFee || !product.available) revised=true
      if(product.kind==='drink'||data.service==='dine_in') {
        item.packaging='none'
        item.cutlery=false
      } else if(item.packaging==='none'||data.reviewPackaging) item.packaging=null
      lines.push({...item,product,note:''})
    }
    return {service:data.service,revised,lines:mergeLines(lines)}
  }catch{return}
}
