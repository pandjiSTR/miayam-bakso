import { z } from 'zod'
import { formatRupiah } from '../../lib/format.ts'
import { endpoint, money } from '../../lib/warung.ts'
import { methodSchema } from '../catalog/catalog.ts'
import { distanceText, methodName, serviceNames } from '../cart/estimate.ts'

const service = z.enum(['dine_in','pickup','delivery'])
const item = z.object({
  product_id:z.uuid().optional(), product_name: z.string(), qty: z.int().positive(), unit_price: money, packaging_unit_fee: money,
  selected_options: z.array(z.object({id:z.uuid().optional(),name:z.string()})), note: z.string().nullable(),
  noodle_choice: z.enum(['with','without']).nullable(), packaging: z.enum(['none','plastic','paper_bowl']),
})
export const messageSchema = z.object({
  id:z.uuid(), sender:z.enum(['guest','admin']), kind:z.enum(['chat','proof','review']),
  body:z.string().max(500), has_photo:z.boolean(), rating:z.int().min(1).max(5).nullable(),
  created_at:z.iso.datetime({offset:true}),
})
export type OrderMessage = z.infer<typeof messageSchema>
// Membalas percakapan juga menandai semua pesan sebelumnya sudah dibaca.
export function unreadCount(chat: Pick<OrderMessage,'sender'>[], self: OrderMessage['sender'], seen: number) {
  const lastReply = chat.findLastIndex(m=>m.sender===self)
  const read = Number.isSafeInteger(seen) && seen<=chat.length ? seen : 0
  return chat.length - Math.max(read,lastReply+1)
}

export const receiptSchema = z.object({
  messages:z.array(messageSchema).optional(),
  guest_seen:z.int().nonnegative().optional(),admin_seen:z.int().nonnegative().optional(),
  prep_at:z.iso.datetime({offset:true}).nullish(),
  shop:z.object({name:z.string(),address:z.string().nullable(),whatsapp:z.string().nullable(),logo_path:z.string().nullable(),thanks:z.string().nullable(),busy:z.boolean()}).optional(),
  reply:z.string().nullish(),eta:z.int().positive().nullish(),
  timeline:z.array(z.object({at:z.iso.datetime({offset:true}),value:z.enum(['new','preparing','ready','delivering','completed','cancelled','paid'])})).optional(),
  order_no: z.string(), created_at: z.iso.datetime({offset:true}), service, method: methodSchema,
  status: z.enum(['new','preparing','ready','delivering','completed','cancelled']),
  payment_status: z.enum(['unpaid','pending_review','paid','refund_due','refunded']),
  total: money, delivery_fee: money, items: z.array(item).min(1),
  distance_m: z.number().nonnegative().nullable(), address: z.string().nullable(), landmark: z.string().nullable(),
  lat: z.number().nullable(), lng: z.number().nullable(),
  instructions: z.object({
    bank_name: z.string().optional(), account_name: z.string().optional(), account_number: z.string().optional(),
    qr_url: z.string().startsWith('/storage/v1/object/sign/qris-demo/').nullish(),
  }),
})
export type Order = z.infer<typeof receiptSchema>
const secret = z.string().regex(/^[a-f0-9]{64}$/)
const keySchema = z.object({ id: z.uuid(), reference: z.uuid(), token: secret })
const saved = z.object({ token: secret, number: z.string(), created: z.int().nonnegative() })
const prefix = 'pak-dodo.v2.' + endpoint + '.'
const pendingKey = prefix + 'pending'
const pendingSchema = keySchema.extend({
  body: z.object({
    idempotency_key: z.uuid(), service, method: methodSchema, customer_name: z.string(),
    phone: z.string().nullable(), delivery_fee:z.string(), total:z.string(),
    address:z.string().optional(), landmark:z.string().nullish(), pin_confirmed:z.boolean().optional(),
    lat:z.number().optional(), lng:z.number().optional(),
    items:z.array(z.object({
      product_id:z.uuid(), qty:z.int().positive(), option_ids:z.array(z.uuid()),
      noodle_choice:item.shape.noodle_choice, packaging:item.shape.packaging, note:item.shape.note,
      unit_price:z.string(), packaging_unit_fee:z.string(),
    })).min(1),
  }),
})
export const requestItems = pendingSchema.shape.body.shape.items
export type Pending = z.infer<typeof pendingSchema>

export function newRequest() {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return {
    id: crypto.randomUUID(), reference: crypto.randomUUID(),
    token: Array.from(bytes, b => b.toString(16).padStart(2,'0')).join(''),
  }
}

export function loadPending() {
  try {
    const value = pendingSchema.parse(JSON.parse(sessionStorage.getItem(pendingKey) ?? 'null'))
    return value.id === value.body.idempotency_key ? value : null
  } catch { return null }
}

export function storePending(value: Pending | null) {
  if (value) sessionStorage.setItem(pendingKey, JSON.stringify(value))
  else sessionStorage.removeItem(pendingKey)
}

type Store = Pick<Storage, 'length' | 'getItem' | 'setItem' | 'key'>
function read(store: Store, reference: string) {
  if (!z.uuid().safeParse(reference).success) return null
  const value = store.getItem(prefix + reference)
  if (!value) return null
  try { return saved.parse(JSON.parse(value)) } catch { return null }
}

export function accessToken(store: Store, reference: string, fragment: string) {
  if (!z.uuid().safeParse(reference).success) return null
  const local = read(store, reference)
  if (!fragment) return local?.token ?? null
  const incoming = secret.safeParse(fragment.slice(1))
  return incoming.success && (!local || local.token === incoming.data) ? incoming.data : null
}

export function remember(store: Store, reference: string, token: string, order: Order) {
  store.setItem(prefix + reference, JSON.stringify({
    token, number: order.order_no, created: Date.parse(order.created_at),
  }))
}

export function listOrders(store: Store) {
  const result = []
  for (let i = 0; i < store.length; i++) {
    const key = store.key(i)
    if (!key?.startsWith(prefix)) continue
    const reference = key.slice(prefix.length)
    const entry = read(store, reference)
    if (entry) result.push({ reference, number: entry.number, created: entry.created })
  }
  return result.sort((a,b) => b.created - a.created)
}

export function detail(i: Order['items'][number]) {
  return [
    i.noodle_choice === 'without' ? 'Tanpa mi' : i.noodle_choice === 'with' ? 'Dengan mi' : '',
    i.selected_options.map(o => o.name).join(', '),
    i.packaging === 'none' ? '' : i.packaging === 'plastic' ? 'Plastik' : 'Paper bowl',
    i.note && 'Catatan · ' + i.note,
  ].filter(Boolean).join(' · ')
}

export function amount(i: Order['items'][number]) {
  return (i.unit_price + i.packaging_unit_fee) * i.qty
}

export function summary(order: Order) {
  return [
    'Pesanan ' + order.order_no,
    serviceNames[order.service],
    ...order.items.map(i => [i.qty + ' × ' + i.product_name, detail(i), formatRupiah(amount(i))]
      .filter(Boolean).join(' · ')),
    ...(order.service === 'delivery' ? [
      order.address, order.landmark,
      'https://www.google.com/maps?q=' + order.lat + ',' + order.lng,
      'Radius ' + distanceText(order.distance_m ?? 0) + ' · Ongkir ' + formatRupiah(order.delivery_fee),
    ] : []),
    'Total ' + formatRupiah(order.total) + ' · ' + methodName(order.method, order.service),
  ].filter(Boolean).join('\n')
}

export function whatsapp(phone: string | null, order: Order) {
  const target = phone?.replace(/[\s()+-]/g,'').replace(/^0/,'62')
  return target && /^628\d{7,12}$/.test(target)
    ? 'https://wa.me/' + target + '?text=' + encodeURIComponent(summary(order)) : null
}
