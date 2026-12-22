import { orderItems, type Line, type Service } from '../cart/line.ts'
import type { Catalog } from '../catalog/catalog.ts'
import { estimate, initialDestination, type Contact, type Destination, type Method } from '../cart/estimate.ts'
import { newRequest, type Pending } from '../orders/localOrders.ts'

type CheckoutData = { lines: Line[]; contact: Contact; service: Service; method: Method | null; destination: Destination }
// Setelah muat ulang, kembalikan draf yang ditolak agar pengguna dapat memperbaikinya.
export function recoverDraft({body}: Pick<Pending,'body'>, catalog: Pick<Catalog,'products'>) {
  const lines: Line[] = body.items.map(i => {
    const product = catalog.products.find(p => p.id === i.product_id)
    const options = i.option_ids.map(id => product?.options.find(o => o.id === id)?.name ?? 'Isian tidak tersedia')
    return {
      product: product ?? {
        id:i.product_id, code:i.product_id, category:'', kind:'food', name:'Menu tidak tersedia',
        available:false, price:Number(i.unit_price), paperBowlFee:Number(i.packaging_unit_fee),
        description:null, photo:'', bestseller:false, noodle_choice_required:false, options:[],
      },
      options, qty:i.qty, packaging:i.packaging, cutlery:!!i.cutlery, noodleChoice:i.noodle_choice, note:i.note ?? '',
    }
  })
  return {
    lines, service:body.service, method:body.method,
    contact:{name:body.customer_name,phone:body.phone ?? ''},
    destination:{
      ...initialDestination(), address:body.address ?? '', landmark:body.landmark ?? '',
      pin:body.lat !== undefined && body.lng !== undefined ? {lat:body.lat,lng:body.lng} : null,
    },
  }
}

export function makeRequest(cart: CheckoutData): Pending {
  const {lines, contact, service, method, destination} = cart
  const {total, fee} = estimate(lines,service,destination)
  if (total === null || fee === null || !method) throw new Error('Pesanan belum lengkap.')
  const key = newRequest()
  return { ...key, body: {
    idempotency_key: key.id, service, method, customer_name: contact.name.trim(),
    phone: contact.phone.replace(/[\s()-]/g,'') || null,
    ...(service === 'delivery' ? {
      ...destination.pin, pin_confirmed: destination.confirmed, address: destination.address.trim(),
      landmark: destination.landmark.trim() || null,
    } : {}),
    items: orderItems(lines),
    delivery_fee: String(fee), total: String(total),
  }}
}
