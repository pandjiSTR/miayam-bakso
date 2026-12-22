import assert from 'node:assert/strict'
import test from 'node:test'
import { products } from '../catalog/fixtures.ts'
import { addLine, chooseNoodles, initialLine, switchPackaging } from '../cart/line.ts'
import { buildSale, canPay, newSale, saleTotal } from './register.ts'

test('U11 dan U25 · kasir bungkus, uang kurang diblokir, uang lebih di luar tagihan',()=>{
  const bakso=products.find(p=>p.code==='BK01')
  assert.ok(bakso)
  const line=initialLine(bakso,'pickup')
  const draft=newSale()
  draft.service='pickup'
  draft.cash='20000'
  draft.lines=[line]
  assert.equal(canPay(draft),false)
  const selected=chooseNoodles({...line,packaging:'plastic'},'without')
  draft.lines=addLine([selected],selected)
  assert.equal(draft.lines.length,1)
  assert.equal(saleTotal(draft.lines),32000)
  assert.throws(()=>buildSale(draft))
  draft.cash='50000'
  const request=buildSale(draft)
  assert.equal(request.service,'pickup')
  assert.equal(request.items[0]?.packaging,'plastic')
  assert.equal(request.items[0]?.qty,2)
  assert.equal(request.delivery_fee,'0')
  assert.equal(request.total,'32000')
  assert.equal(request.cash_received,'50000')
  assert.equal(request.phone,null)
  assert.equal('token' in request,false)
})

test('Kemasan mengikuti layanan, pembayaran digital perlu diperiksa dan revisi memakai kunci baru',()=>{
  const product=products.find(p=>p.code==='MA01')
  assert.ok(product)
  const draft=newSale()
  draft.lines=[{...initialLine(product,'pickup'),packaging:'paper_bowl'}]
  assert.equal(saleTotal(draft.lines),14500)
  draft.lines=switchPackaging(draft.lines,'dine_in')
  assert.equal(saleTotal(draft.lines),13000)
  draft.method='transfer'
  assert.equal(canPay(draft),false)
  draft.confirmed=true
  const first=buildSale(draft)
  assert.equal(first.confirmed,true)
  assert.equal('cash_received' in first,false)
  draft.service='pickup'
  draft.lines=switchPackaging(draft.lines,'pickup')
  assert.equal(canPay(draft),false)
  draft.lines=switchPackaging(draft.lines,'pickup',{packaging:'plastic',cutlery:true})
  assert.equal(buildSale(draft).total,'14000')
  assert.notEqual(buildSale(draft).idempotency_key,first.idempotency_key)
})
