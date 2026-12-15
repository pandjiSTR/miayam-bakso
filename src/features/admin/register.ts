import { createStore } from 'zustand'
import { z } from 'zod'
import { endpoint, money } from '../../lib/warung.ts'
import { estimate, initialDestination, type Method } from '../cart/estimate.ts'
import { lineError, orderItems, type Line } from '../cart/line.ts'
import { methodSchema, type Catalog } from '../catalog/catalog.ts'
import { receiptSchema, requestItems } from '../orders/localOrders.ts'

const nominal=z.string().regex(/^\d+$/).refine(value=>Number.isSafeInteger(Number(value)))
const requestSchema=z.object({
  idempotency_key:z.uuid(),service:z.enum(['dine_in','pickup']),method:methodSchema,
  customer_name:z.string(),phone:z.string().nullable(),items:requestItems,
  total:nominal,delivery_fee:z.literal('0'),
  confirmed:z.literal(true).optional(),cash_received:nominal.optional(),
})
type Request=z.infer<typeof requestSchema>
export const resultSchema=receiptSchema.pick({order_no:true,total:true,method:true}).extend({
  change:money.nullable(),channel:z.literal('pos'),payment_status:z.literal('paid'),status:z.literal('completed'),
})
type Draft={
  lines:Line[];service:'dine_in'|'pickup';method:Method;cash:string;confirmed:boolean
  name:string;phone:string;review:boolean|null
}
export type Register=Draft & {
  pending:Request|null;busy:boolean;error:string;result:z.infer<typeof resultSchema>|null
}
export function newSale():Register {
  return {lines:[],service:'dine_in',method:'cash',cash:'',confirmed:false,name:'',phone:'',
    review:null,pending:null,busy:false,error:'',result:null}
}

export function createRegister(owner:string) {
  const key='pak-dodo.pos.'+endpoint+'.'+owner
  const state=newSale()
  try {
    const pending=requestSchema.safeParse(JSON.parse(sessionStorage.getItem(key) ?? 'null'))
    if (pending.success) state.pending=pending.data
  } catch { /* Periksa lagi akses penyimpanan sebelum mengirim transaksi. */ }
  const store=createStore<Register>(()=>state)
  return {
    store,
    remember(request:Request) {sessionStorage.setItem(key,JSON.stringify(request))},
    forget() {sessionStorage.removeItem(key)},
  }
}
export type RegisterSession=ReturnType<typeof createRegister>

export function saleTotal(lines:Line[]) {
  return estimate(lines,'dine_in',initialDestination()).subtotal
}

export function canPay(draft:Draft) {
  const total=saleTotal(draft.lines)
  return draft.lines.length>0 && !draft.lines.some(lineError) && !draft.review && Number.isSafeInteger(total)
    && (draft.method==='cash' ? Number.isSafeInteger(Number(draft.cash)) && Number(draft.cash)>=total : draft.confirmed)
}

export function buildSale(draft:Draft):Request {
  if(!canPay(draft)) throw new Error('Periksa pesanan dan pembayaran.')
  return {
    idempotency_key:crypto.randomUUID(),method:draft.method,service:draft.service,
    customer_name:draft.name.trim(),phone:draft.phone.replace(/[\s()-]/g,'')||null,
    items:orderItems(draft.lines),total:String(saleTotal(draft.lines)),delivery_fee:'0',
    ...(draft.method==='cash'?{cash_received:draft.cash}:{confirmed:true}),
  }
}

export function reconcileLines(lines:Line[],catalog:Catalog) {
  return lines.map(line=>{
    const product=catalog.products.find(p=>p.id===line.product.id)
    if(!product || product.kind!==line.product.kind) return {...line,product:{...line.product,available:false}}
    return {...line,product}
  })
}
