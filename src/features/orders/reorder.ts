import type { Product } from '../catalog/catalog.ts'
import { lineError, type Line } from '../cart/line.ts'
import type { Order } from './localOrders.ts'

export function repeatLines(order:Pick<Order,'items'>, catalog:{products:Product[]}) {
  const lines:Line[]=[]
  for (const item of order.items) {
    const product=catalog.products.find(p=>p.id===item.product_id)
    if (!product?.available) return {error:item.product_name+' sedang tidak tersedia. Pilih menu lain.'}
    const options:string[]=[]
    for(const selected of item.selected_options){
      const match=product.options.find(o=>o.id===selected.id && o.name===selected.name)
      if(!match) return {error:'Isian '+product.name+' berubah. Pilih kembali dari menu.'}
      options.push(match.name)
    }
    const line={product,options,note:item.note??'',qty:item.qty,packaging:item.packaging,cutlery:!!item.cutlery_unit_fee,noodleChoice:item.noodle_choice}
    if(lineError(line)) return {error:'Pilihan '+product.name+' berubah. Pilih kembali dari menu.'}
    lines.push(line)
  }
  return {lines}
}
