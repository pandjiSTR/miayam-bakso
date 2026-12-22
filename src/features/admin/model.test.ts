import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultTab, invalidRate, nextAction, nextStage, previousStage, phoneLink, type Entry } from './model.ts'

const digital: Pick<Entry, 'method' | 'payment_status' | 'status' | 'service'> = {
  method: 'transfer', payment_status: 'unpaid', status: 'new', service: 'pickup',
}

test('Digital menunggu laporan dan verifikasi sebelum disiapkan', () => {
  assert.equal(nextAction(digital), 'Lihat pembayaran')
  assert.equal(nextAction({ ...digital, method: 'qris', payment_status: 'pending_review' }), 'Periksa pembayaran')
  assert.equal(nextAction({ ...digital, payment_status: 'paid' }), 'Mulai siapkan')
})

test('COD dapat disiapkan dan diantar sebelum lunas, penyelesaian menunggu pembayaran', () => {
  const cod = { ...digital, method: 'cash', service: 'delivery' } as const
  assert.equal(nextAction(cod), 'Mulai siapkan')
  assert.equal(nextAction({ ...cod, status: 'preparing' }), 'Tandai siap')
  assert.equal(nextAction({ ...cod, status: 'ready' }), 'Mulai antar')
  assert.equal(nextAction({ ...cod, status: 'delivering' }), 'Terima tunai')
  assert.equal(nextAction({ ...cod, status: 'delivering', payment_status: 'paid' }), 'Selesaikan')
  assert.equal(nextAction({ ...cod, status: 'ready', service: 'dine_in' }), 'Terima tunai')
})

test('Transaksi akhir hanya membuka rincian kecuali masih perlu pengembalian', () => {
  assert.equal(nextAction({ ...digital, status: 'cancelled', payment_status: 'refund_due' }), 'Catat pengembalian')
  assert.equal(nextAction({ ...digital, status: 'cancelled', payment_status: 'refunded' }), 'Lihat rincian')
  assert.equal(nextAction({ ...digital, status: 'completed', payment_status: 'paid' }), 'Lihat rincian')
})

test('Tarif mulai dari nol, berurutan, tidak beririsan, dalam rupiah utuh', () => {
  const first = { min_m: 0, max_m: 1000, fee: 0 }
  const second = { min_m: 1000, max_m: 2000, fee: 8000 }
  assert.equal(invalidRate([first, second]), -1)
  assert.equal(invalidRate([second]), 0)
  for (const min_m of [999, 1001]) assert.equal(invalidRate([first, { ...second, min_m }]), 1)
  for (const fee of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1]) assert.equal(invalidRate([{ ...first, fee }]), 0)
  assert.equal(invalidRate([{ ...first, max_m: 0 }]), 0)
})

test('Tautan WhatsApp hanya memakai angka nomor Indonesia yang valid', () => {
  assert.equal(phoneLink(null), null)
  assert.equal(phoneLink('08abc'), null)
  assert.equal(phoneLink('0800-000-0000'), phoneLink('+62 8000000000'))
  assert.equal(phoneLink('08000000000'), 'https://wa.me/628000000000')
})

test('Panel pesanan membuka bagian yang sesuai dengan tindakan berikutnya', () => {
  assert.equal(defaultTab(digital),'payment')
  assert.equal(defaultTab({...digital,payment_status:'paid'}),'detail')
  assert.equal(defaultTab({...digital,payment_status:'refund_due',status:'cancelled'}),'payment')
  assert.equal(defaultTab({...digital,status:'cancelled'}),'detail')
  const cod = {...digital,method:'cash',service:'delivery'} as const
  assert.equal(defaultTab({...cod,status:'ready'}),'detail')
  assert.equal(defaultTab({...cod,status:'delivering'}),'payment')
})

test('Kartu hanya menawarkan langkah langsung yang valid',()=>{
  assert.equal(nextStage(digital),null)
  assert.equal(nextStage({...digital,payment_status:'pending_review'}),null)
  assert.equal(nextStage({...digital,payment_status:'paid',status:'preparing'}),'ready')
  assert.equal(nextStage({...digital,method:'cash',status:'ready'}),null)
  assert.equal(nextStage({...digital,method:'cash',status:'ready',service:'delivery'}),'delivering')
  assert.equal(previousStage('delivering'),'ready')
  assert.equal(previousStage('ready'),'preparing')
  assert.equal(previousStage('preparing'),'new')
  for(const status of ['new','completed','cancelled'] as const) assert.equal(previousStage(status),null)
})
