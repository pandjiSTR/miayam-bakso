import assert from 'node:assert/strict'
import test from 'node:test'
import { products } from '../catalog/fixtures.ts'
import { estimate, fieldErrors, initialDestination } from './estimate.ts'
import { chooseNoodles, initialLine, toggleOption, type Line } from './line.ts'
import { useWebCart } from './webCart.ts'

function make(code: string): Line {
  const product = products.find((p) => p.code === code)
  assert.ok(product)
  const line = initialLine(product, 'delivery')
  if(line.packaging===null) line.packaging='plastic'
  return product.noodle_choice_required ? chooseNoodles(line, 'without') : line
}

const start = initialDestination()
const confirmed = { ...start, pin: {lat:0,lng:0.015289}, quote: {distance_m:1700,delivery_fee:8000,expires:Date.now()+300000}, confirmed: true, address: 'Jalan Contoh', landmark: 'Pintu A' }

test('U18–U20 · subtotal, konfirmasi, pin bergeser, peta gagal dan pergantian layanan', () => {
  const cart = useWebCart.getState()
  cart.reset()
  cart.selectService('delivery')
  cart.add({ ...make('MA01'), note: 'Tanpa kecap' })
  cart.add({ ...make('BK02'), packaging: 'paper_bowl', noodleChoice: 'with', options: ['Mi kuning', 'Bihun', 'Bawang goreng'] })
  const costs = () => {
    const s = useWebCart.getState()
    return estimate(s.lines, s.service, s.destination)
  }
  assert.equal(costs().subtotal, 30500)
  assert.equal(costs().total, null)
  cart.setDestination(confirmed)
  assert.equal(costs().total, 38500)
  cart.setDestination({ landmark: 'Pintu B' })
  assert.equal(costs().fee, 8000)
  cart.movePin({ lat: 0, lng: 0.038 })
  assert.equal(costs().fee, null)
  assert.equal(useWebCart.getState().destination.confirmed, false)
  cart.setDestination(confirmed)
  cart.setDestination({ failed: true })
  assert.equal(costs().total, null)
  cart.selectService('pickup')
  assert.deepEqual(useWebCart.getState().destination, start)
  assert.equal(costs().total, 30500)
  cart.selectService('dine_in')
  assert.equal(costs().total, 29000)
})

test('U06 · contoh Rp56.500 menjadi Rp47.000', () => {
  const items: Line[] = [{ ...make('MA03'), packaging: 'paper_bowl' }, make('BK03'), make('MN02')]
  assert.equal(estimate(items, 'delivery', confirmed).total, 56500)
  const cart = useWebCart.getState()
  cart.reset()
  cart.selectService('delivery')
  items.forEach(cart.add)
  cart.selectService('dine_in')
  assert.equal(estimate(useWebCart.getState().lines, 'dine_in', start).total, 47000)
})

test('U01 dan U03 · bedakan isian, abaikan minuman, gabung hanya setelah edit identik', () => {
  const cart = useWebCart.getState()
  cart.reset()
  cart.selectService('delivery')
  const first = make('BK02')
  cart.add(first)
  cart.add({ ...make('MN02'), qty: 2 })
  assert.equal(estimate(useWebCart.getState().lines, 'delivery', start).missing, 1)
  cart.add(toggleOption(first, 'Toge'))
  assert.equal(useWebCart.getState().lines.length, 3)
  cart.replace(2, first)
  assert.equal(useWebCart.getState().lines[0]?.qty, 2)
  cart.replace(1, null)
  cart.replace(0, null)
  assert.equal(useWebCart.getState().lines.length, 0)
})


test('D1 dan D4 · nama, nomor dan alamat diperiksa sesuai layanan', () => {
  const contact = { name: 'Contoh', phone: '' }
  assert.equal(fieldErrors('dine_in', contact, start).phone, '')
  for(const service of ['pickup','delivery'] as const) assert.equal(fieldErrors(service, contact, start).phone,'')
  assert.ok(fieldErrors('delivery', contact, start).address)
  assert.ok(fieldErrors('dine_in', { name: ' ', phone: '' }, start).name)
  assert.ok(fieldErrors('pickup', { ...contact, phone: '123' }, start).phone)
})

test('kutipan kedaluwarsa dan minimum dinamis menahan checkout', () => {
  const lines = [{...make('MA01'), qty:2}]
  assert.equal(estimate(lines,'delivery',{...confirmed,quote:{...confirmed.quote,expires:0}}).total,null)
  assert.equal(estimate(lines,'delivery',confirmed,3).missing,1)
})
