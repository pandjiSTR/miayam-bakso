import { brand } from '../catalog/catalog.ts'
import { formatDateWib,formatRupiah as rp,formatTimeWib } from '../../lib/format.ts'
import { amount, detail, type Order } from '../orders/localOrders.ts'
import { serviceNames,methodName } from '../cart/estimate.ts'

export type Receipt=Order & {change:number|null}
export type Paper=58|80
export function receiptLines(o:Receipt,width:Paper){
  const columns=width===58?28:40
  const lines:string[]=[]
  function put(text:string,center=false){
    let part=''
    function flush(){
      if(!part) return
      lines.push(' '.repeat(center?Math.floor((columns-part.length)/2):0)+part)
      part=''
    }
    for(let word of text.split(/\s+/)){
      if(part.length+1+word.length>columns)flush()
      while(word.length>columns){lines.push(word.slice(0,columns));word=word.slice(columns)}
      part+=(part?' ':'')+word
    }
    flush()
  }
  function cost(name:string,value:number){
    const price=rp(value)
    if(name.length+1+price.length>columns){put(name);name=''}
    lines.push(name+price.padStart(columns-name.length))
  }
  const rule='-'.repeat(columns)
  put(o.shop?.name||brand,true)
  if(o.shop?.address) put(o.shop.address,true)
  if(o.shop?.whatsapp) put(o.shop.whatsapp,true)
  put('Pesanan #'+o.order_no+' · '+serviceNames[o.service],true)
  put(formatDateWib(new Date(o.created_at))+' '+formatTimeWib(new Date(o.created_at)),true)
  lines.push(rule)
  for(const item of o.items){
    cost(item.qty+' x '+item.product_name,amount(item))
    put(detail(item))
  }
  lines.push(rule)
  if(o.service==='delivery') cost('Ongkir',o.delivery_fee)
  cost('TOTAL',o.total)
  if(o.change!==null){cost('Tunai',o.total+o.change);cost('Kembalian',o.change)}
  put(methodName(o.method,o.service)+' · '+(o.payment_status==='paid'?'LUNAS':'BELUM LUNAS'),true)
  if(o.status==='cancelled')put('DIBATALKAN',true)
  lines.push(rule)
  put(o.shop?.thanks||'Terima kasih!',true)
  return lines
}

export function printReceipt(o:Receipt,width:Paper){
  const frame=document.createElement('iframe')
  frame.title='Cetak struk'
  frame.style.cssText='position:fixed;left:-9999px;top:0;width:'+width+'mm;border:0'
  document.body.append(frame)
  const doc=frame.contentDocument
  const view=frame.contentWindow
  if(!doc||!view){frame.remove();throw new Error()}
  const style=doc.createElement('style')
  const lines=receiptLines(o,width)
  const height=lines.length*4.3+14
  style.textContent='@page{margin:0;size:'+width+'mm '+height+'mm}body{margin:4mm}pre{font:8pt/4.3mm monospace;white-space:pre-wrap;margin:0;overflow-wrap:anywhere;color:black}'
  doc.head.append(style)
  const pre=doc.createElement('pre')
  pre.textContent=lines.join('\n')
  doc.body.append(pre)
  view.addEventListener('afterprint',()=>frame.remove(),{once:true})
  window.setTimeout(()=>frame.remove(),90000)
  view.focus()
  view.print()
}
