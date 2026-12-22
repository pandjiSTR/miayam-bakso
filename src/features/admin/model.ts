import { z } from 'zod'
import { money } from '../../lib/warung.ts'
import { catalogSchema, methodSchema } from '../catalog/catalog.ts'
import { receiptSchema } from '../orders/localOrders.ts'

const nullable = z.string().nullable()
export const settingsSchema = z.object({
  store: catalogSchema.shape.store.extend({mode:z.enum(['open','closed','scheduled'])}),
  rates: catalogSchema.shape.rates,
  methods: z.array(z.object({
    method:methodSchema, enabled:z.boolean(), qr_path:nullable,
    bank_name:nullable,account_name:nullable,account_number:nullable,
  })),
  active:z.int(),
})
export const adminCatalog = catalogSchema.extend({
  categories:z.array(catalogSchema.shape.categories.element.extend({sort_order:z.int()})),
  options:z.array(z.object({id:z.uuid(),name:z.string(),group_name:z.enum(['noodle','garnish'])})),
})
const fields = receiptSchema.shape
export const queueSchema = z.array(z.object({
  review_at:z.iso.datetime({offset:true}).nullish(), awaiting_reply:z.boolean().optional(), rating:z.int().min(1).max(5).nullish(),
  id:z.uuid(),order_no:fields.order_no, created_at:fields.created_at,
  customer_name:nullable,service:fields.service,status:fields.status,method:fields.method,
  total:money,qty:z.int().positive(),payment_status:fields.payment_status,channel:z.enum(['web','pos']),
}))
export const detailSchema = receiptSchema.extend({
  id:z.uuid(), channel:z.enum(['web','pos']), change:money.nullable(), phone:nullable, customer_name:nullable,
  events:z.array(z.object({event_type:z.string(),new_value:z.string(),reason:nullable})),
})
export type Settings = z.infer<typeof settingsSchema>
export type Products = z.infer<typeof adminCatalog>
export type Entry = z.infer<typeof queueSchema>[number]
export type Detail = z.infer<typeof detailSchema>
export const statusLabel = {
  new:'Baru', preparing:'Diproses', ready:'Siap', delivering:'Diantar',
  completed:'Selesai', cancelled:'Dibatalkan',
}
export const paymentLabel = {
  unpaid:'Belum dibayar',pending_review:'Menunggu verifikasi',paid:'Lunas',
  refund_due:'Perlu pengembalian',refunded:'Dikembalikan',
}

type QueueAction=Pick<Entry,'status'|'service'|'method'|'payment_status'>

export function defaultTab(order:QueueAction) {
  const {status,method,service,payment_status:payment}=order
  if (payment==='refund_due') return 'payment'
  if (status==='completed' || status==='cancelled' || payment==='paid') return 'detail'
  if (method!=='cash' || status==='delivering' || (status==='ready' && service!=='delivery')) return 'payment'
  return 'detail'
}

export function nextStage({status,service,method,payment_status:payment}:QueueAction) {
  if (method!=='cash' && payment!=='paid') return null
  if (status==='new') return 'preparing'
  if (status==='preparing') return 'ready'
  if (status==='ready' && service==='delivery') return 'delivering'
  if ((status==='ready' || status==='delivering') && payment==='paid') return 'completed'
  return null
}

export function previousStage(status:Entry['status']) {
  if (status==='delivering') return 'ready'
  if (status==='ready') return 'preparing'
  if (status==='preparing') return 'new'
  return null
}

export function nextAction(order: QueueAction) {
  const {status,method,payment_status:payment} = order
  if (status === 'cancelled') return payment === 'refund_due' ? 'Catat pengembalian' : 'Lihat rincian'
  if (status === 'completed') return 'Lihat rincian'
  if (payment === 'pending_review') return 'Periksa pembayaran'
  if (method !== 'cash' && payment !== 'paid') return 'Lihat pembayaran'
  const next=nextStage(order)
  if (next==='preparing') return 'Mulai siapkan'
  if (next==='ready') return 'Tandai siap'
  if (next==='delivering') return 'Mulai antar'
  return next==='completed' ? 'Selesaikan' : 'Terima tunai'
}

export function invalidRate(rates: Settings['rates']) {
  return rates.findIndex((r,i) => !Number.isSafeInteger(r.min_m) || !Number.isSafeInteger(r.max_m)
    || r.min_m !== (rates[i-1]?.max_m ?? 0) || r.max_m <= r.min_m ||
    !Number.isSafeInteger(r.fee) || r.fee < 0)
}

export function phoneLink(raw:string|null) {
  const phone = raw?.replace(/[\s()+-]/g,'').replace(/^0/,'62')
  return phone && /^628\d{7,12}$/.test(phone) ? 'https://wa.me/'+phone : null
}
