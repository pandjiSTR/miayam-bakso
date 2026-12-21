import assert from 'node:assert/strict'
import test from 'node:test'
import { products } from '../catalog/fixtures.ts'
import { initialLine } from '../cart/line.ts'
import { initialDestination } from '../cart/estimate.ts'
import { makeRequest, recoverDraft } from '../checkout/request.ts'
import { unreadCount, listOrders, newRequest, accessToken, receiptSchema, remember, summary, whatsapp } from './localOrders.ts'

const order = receiptSchema.parse({
  order_no:'31',created_at:'2026-12-15T00:00:00+00:00',method:'cash',status:'new',
  payment_status:'unpaid',service:'delivery',distance_m:1700,delivery_fee:'8000',total:'38500',
  lat:-6.2,lng:106.8,address:'Alamat simulasi',landmark:'Patokan',instructions:{},
  items:[
    {product_name:'Mi Ayam',qty:1,unit_price:'13000',packaging_unit_fee:'0',packaging:'plastic',
      noodle_choice:null,note:'Tanpa kecap',selected_options:[{name:'Sawi'}]},
    {product_name:'Bakso Urat',qty:1,unit_price:'16000',packaging_unit_fee:'1500',packaging:'paper_bowl',
      noodle_choice:'with',note:null,selected_options:[{name:'Bihun'}]},
  ],
})

test('D2 · akses menggunakan rahasia, riwayat tidak menampung alamat atau isi transaksi', () => {
  const data = new Map<string,string>()
  const store = {
    getItem: (key:string) => data.get(key) ?? null,
    setItem: (key:string,value:string) => {data.set(key,value)},
    key: (index:number) => Array.from(data.keys())[index] ?? null,
    get length() { return data.size },
  }
  const {reference,token,id} = newRequest()
  assert.notEqual(reference,id)
  assert.match(token,/^[a-f0-9]{64}$/)
  assert.equal(accessToken(store,reference,''),null)
  assert.equal(accessToken(store,reference,'#'+token),token)
  remember(store,reference,token,order)
  remember(store,reference,token,order)
  assert.equal(accessToken(store,reference,''),token)
  assert.equal(accessToken(store,id,''),null)
  assert.equal(accessToken(store,reference,'#'+newRequest().token),null)
  assert.equal(listOrders(store).length,1)
  assert.doesNotMatch(JSON.stringify([...data.values()]),/Alamat|Bakso|kecap|Patokan/)
  assert.ok(!JSON.stringify(listOrders(store)).includes(token))
  for (const key of data.keys()) data.set(key,'rusak')
  assert.deepEqual(listOrders(store),[])
})

test('WhatsApp hanya menyertakan lokasi untuk pengantaran dan mempertahankan baris', () => {
  const link = whatsapp('08000000000',order)
  assert.ok(link)
  const message = new URL(link).searchParams.get('text')
  assert.equal(message,summary(order))
  assert.match(summary(order), /Sawi.*Plastik.*Tanpa kecap/)
  assert.match(summary(order), /Bihun.*Paper bowl/)
  assert.match(summary(order), /maps.*-6.2,106.8/)
  assert.match(summary(order), /Rp38.500.*COD/)
  assert.equal(whatsapp(null,order),null)
  assert.doesNotMatch(summary({...order,service:'pickup'}), /maps|Alamat|Patokan/)
})

test('permintaan web memisahkan token dan membuang tujuan saat layanan berubah', () => {
  const item=products[0]
  assert.ok(item)
  const delivery = {lines:[initialLine(item,'delivery')],service:'delivery' as const,method:'cash' as const,
    contact:{name:'Contoh',phone:'08000000000'},destination:{...initialDestination(),pin:{lat:0,lng:0},
      confirmed:true,quote:{delivery_fee:8000,distance_m:1700,expires:Date.now()+300000},address:'Alamat'}}
  const request = makeRequest(delivery)
  assert.equal(request.body.total,'21000')
  assert.equal(request.body.pin_confirmed,true)
  assert.equal(request.body.idempotency_key,request.id)
  assert.ok(!JSON.stringify(request.body).includes(request.token))
  const restored = recoverDraft(request,{products: []})
  assert.equal(restored.lines.length,1)
  assert.equal(restored.lines[0]?.product.available,false)
  assert.equal(restored.destination.confirmed,false)
  assert.equal(restored.contact.phone,'08000000000')
  const pickup = makeRequest({...delivery,service:'pickup'})
  assert.equal(pickup.body.total,'13000')
  assert.doesNotMatch(JSON.stringify(pickup.body),/address|landmark|lat"|lng"|pin_confirmed/)
  assert.notEqual(request.id,pickup.id)
})

test('Penghitung chat hanya menandai pesan masuk setelah dibaca atau dibalas', () => {
  const guest = {sender:'guest'} as const
  const admin = {sender:'admin'} as const
  const chat = [guest,admin,guest,guest]
  assert.equal(unreadCount(chat,'admin',0),2)
  assert.equal(unreadCount(chat,'admin',3),1)
  assert.equal(unreadCount(chat,'admin',4),0)
  assert.equal(unreadCount(chat,'guest',0),0)
  assert.equal(unreadCount(chat,'admin',NaN),2)
  assert.equal(unreadCount([],'guest',0),0)
})
