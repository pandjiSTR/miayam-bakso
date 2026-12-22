import assert from 'node:assert/strict'
import test from 'node:test'
import { products, fillings, noodles } from '../catalog/fixtures.ts'
import {
  addLine, chooseNoodles, initialLine, lineError,
  linePrice, toggleOption, type Line,
} from './line.ts'
import { useWebCart } from './webCart.ts'

function product(code: string) {
  const item = products.find((p) => p.code === code)
  assert.ok(item)
  return item
}

test('sembilan produk dan harga satuan sesuai PRD §2', () => {
  assert.deepEqual(products.map((p) => [p.code, p.price]), [
    ['MA01', 13000], ['MA02', 16000], ['MA03', 17000], ['MA04', 32000],
    ['BK01', 16000], ['BK02', 16000], ['BK03', 25000], ['MN01', 3000], ['MN02', 5000],
  ])
  assert.deepEqual(products.filter((p) => p.noodle_choice_required).map((p) => p.code),
    ['BK01', 'BK02', 'BK03'])
})


test('Mi Ayam hanya memiliki sawi di awal dan seluruh isian tambahan gratis', () => {
  const item = initialLine(product('MA03'), 'dine_in')
  assert.deepEqual(item.options, ['Sawi'])
  assert.equal(item.packaging, 'none')
  const plain = toggleOption(item, 'Sawi')
  const full = fillings.reduce(toggleOption, plain)
  assert.deepEqual(full.options, ['Sawi','Bawang goreng'])
  assert.equal(linePrice(full), 17000)
  assert.equal(lineError(plain), null)
  assert.deepEqual(item.options, ['Sawi'])
})

test('U02 — wajib pilih mi, Tanpa mi menghapus semua jenis dan menjaga pelengkap', () => {
  const item = initialLine(product('BK02'), 'pickup')
  assert.ok(lineError(item))
  assert.equal(item.packaging, null)
  item.packaging='plastic'
  const withNoodles = chooseNoodles(item, 'with')
  assert.ok(lineError(withNoodles))
  const full = noodles.reduce(toggleOption, toggleOption(withNoodles, 'Toge'))
  assert.equal(lineError(full), null)
  assert.equal(full.options.length, 4)
  const without = chooseNoodles(full, 'without')
  assert.deepEqual(without.options, ['Toge'])
  assert.equal(lineError(without), null)
  assert.equal(linePrice(without), linePrice(full))
  assert.ok(lineError(chooseNoodles(without, 'with')))
})

test('paper bowl dikenakan per porsi dan minuman tidak memakai kemasan', () => {
  const line: Line = {
    ...chooseNoodles(initialLine(product('BK02'), 'pickup'), 'without'),
    packaging: 'paper_bowl',
  }
  assert.equal(linePrice(line), 17500)
  assert.equal(linePrice({ ...line, qty: 2 }), 35000)
  const tea = initialLine(product('MN02'), 'pickup')
  assert.equal(tea.packaging, 'none')
  assert.deepEqual(tea.options, [])
  assert.equal(linePrice({ ...tea, qty: 2 }), 10000)
})

test('tolak produk habis dan pilihan belum lengkap, pisahkan catatan serta isian', () => {
  const item = initialLine(product('MA01'), 'pickup')
  assert.equal(addLine([],item).length,0)
  item.packaging='plastic'
  assert.deepEqual(addLine([], { ...item, product: { ...item.product, available: false } }), [])
  assert.deepEqual(addLine([], initialLine(product('BK01'), 'pickup')), [])
  const lines = [item, item, { ...item, note: 'Tanpa kecap' }, toggleOption(item, 'Sawi')]
    .reduce<Line[]>(addLine, [])
  assert.deepEqual(lines.map((l) => l.qty), [2, 1, 1])
})

test('draf web menghapus biaya saat Di tempat dan memerlukan pilihan saat berganti ke bungkus', () => {
  const { selectService, add } = useWebCart.getState()
  selectService('delivery')
  assert.equal(useWebCart.getState().service, 'delivery')
  selectService('pickup')
  add({ ...initialLine(product('MA02'), 'pickup'), packaging: 'paper_bowl' })
  add(initialLine(product('MN01'), 'pickup'))
  selectService('dine_in')
  assert.deepEqual(useWebCart.getState().lines.map(linePrice), [16000, 3000])
  selectService('pickup')
  assert.equal(useWebCart.getState().service,'dine_in')
  selectService('pickup',{packaging:'plastic',cutlery:true})
  assert.deepEqual(useWebCart.getState().lines.map(linePrice),[17000,3000])
  selectService('delivery')
  assert.deepEqual(useWebCart.getState().lines.map((l) => l.packaging), ['plastic', 'none'])
})

test('alat makan per porsi memisahkan baris dan dibersihkan saat di tempat',()=>{
  const item:Line={...initialLine(product('MA01'),'pickup'),packaging:'paper_bowl',qty:2}
  const lines=addLine([item],{...item,cutlery:true})
  assert.deepEqual(lines.map(linePrice),[29000,31000])
  useWebCart.getState().selectService('dine_in')
  assert.ok(useWebCart.getState().lines.every(l=>!l.cutlery))
})
