import { cutleryPrice, linePrice, type Line, type Service } from './line.ts'

export const serviceNames = {
  dine_in: 'Di tempat', pickup: 'Ambil sendiri', delivery: 'Diantar',
}

export type Method = 'cash' | 'qris' | 'transfer'
export function methodName(method: Method, service: Service) {
  if (method === 'cash') return service === 'delivery' ? 'COD' : 'Bayar di warung'
  return method === 'qris' ? 'QRIS' : 'Transfer bank'
}

export type Pin = { lat: number; lng: number }
export type Destination = {
  pin: Pin | null
  quote: { distance_m: number; delivery_fee: number; expires: number } | null
  confirmed: boolean
  failed: boolean
  address: string
  landmark: string
}
export function initialDestination(): Destination {
  return { pin: null, quote: null, confirmed: false, failed: false, address: '', landmark: '' }
}

export function distanceText(meters: number) {
  const km = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
  return `${km.format(meters / 1000)} km`
}

export function estimate(lines: Line[], service: Service, destination: Destination, minimum = 2) {
  const product = lines.reduce((sum, l) => sum + l.product.price * l.qty, 0)
  const subtotal = lines.reduce((sum, l) => sum + linePrice(l), 0)
  const sets = lines.reduce((sum,l)=>sum+(l.cutlery ? l.qty : 0),0)
  const portions = lines.reduce((sum, l) => sum + (l.product.kind === 'food' ? l.qty : 0), 0)
  const delivery = service === 'delivery'
  const missing = delivery ? Math.max(0, minimum - portions) : 0
  const fee = !delivery ? 0 : destination.confirmed && !destination.failed
    ? destination.quote && destination.quote.expires > Date.now() ? destination.quote.delivery_fee : null : null
  return {
    product, subtotal, sets, cutlery: sets * cutleryPrice, packaging: subtotal - product - sets * cutleryPrice, missing, fee,
    total: fee === null ? null : subtotal + fee,
  }
}

export function lineDescription(line: Line) {
  if (line.product.kind === 'drink') return ''
  return [
    line.noodleChoice === 'without' ? 'Tanpa mi' : '',
    line.options.join(', ') || (!line.noodleChoice ? 'Tanpa isian tambahan' : ''),
    !line.packaging || line.packaging === 'none' ? '' : line.packaging === 'plastic' ? 'Plastik' : 'Paper bowl',
    line.cutlery ? `Alat makan × ${line.qty}` : '',
  ].filter(Boolean).join(' · ')
}

export type Contact = { name: string; phone: string }

export function fieldErrors(service: Service, contact: Contact, destination: Destination) {
  const phone = contact.phone.replace(/[\s()-]/g, '')
  return {
    name: contact.name.trim() ? '' : 'Masukkan nama singkat.',
    phone: contact.phone.trim() && !/^(?:0|\+?62)8\d{7,12}$/.test(phone)
        ? 'Gunakan nomor WhatsApp berawalan 08 atau +628.' : '',
    address: service === 'delivery' && !destination.address.trim() ? 'Masukkan alamat lengkap.' : '',
  }
}
