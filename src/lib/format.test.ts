import assert from 'node:assert/strict'
import test from 'node:test'
import { formatDateWib, formatRupiah, formatTimeWib } from './format.ts'

test('rupiah sesuai contoh PRD tanpa spasi atau pecahan', () => {
  assert.equal(formatRupiah(0), 'Rp0')
  assert.equal(formatRupiah(-0), 'Rp0')
  assert.equal(formatRupiah(1500), 'Rp1.500')
  assert.equal(formatRupiah(56500), 'Rp56.500')
  assert.equal(formatRupiah(30500n), 'Rp30.500')
})

test('nominal bigint di atas batas aman number tetap utuh', () => {
  assert.equal(formatRupiah(9007199254740993n), 'Rp9.007.199.254.740.993')
})

test('tolak angka pecahan, negatif, tidak terbatas, dan tidak presisi', () => {
  for (const value of [-1, -1n, NaN, Infinity, 1.5, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => formatRupiah(value), RangeError)
  }
})

test('jam WIB memakai format 24 jam pada batas jadwal PRD', () => {
  const hours = ['04:59', '05:00', '12:59', '13:00']
  assert.deepEqual(
    hours.map((hhmm) => formatTimeWib(new Date(`2026-12-14T${hhmm}:00Z`))),
    ['11.59 WIB', '12.00 WIB', '19.59 WIB', '20.00 WIB'],
  )
})

test('tanggal dan jam WIB berganti tepat pukul 17.00 UTC', () => {
  const before = new Date('2026-12-31T16:59:59.999Z')
  const after = new Date('2026-12-31T17:00:00Z')
  assert.equal(formatDateWib(before), '31 Desember 2026')
  assert.equal(formatTimeWib(before), '23.59 WIB')
  assert.equal(formatDateWib(after), '1 Januari 2027')
  assert.equal(formatTimeWib(after), '00.00 WIB')
})
