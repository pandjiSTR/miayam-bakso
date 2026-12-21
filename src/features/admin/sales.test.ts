import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compareMetric, dailyRevenue, dateRange, hourlyRevenue, previousRange, todayWib } from './sales.ts'

test('U30 · periode pembanding sama panjang, berurutan dan mencakup tahun kabisat',()=>{
  assert.deepEqual(previousRange({from:'2024-03-01',to:'2024-03-03'}),{from:'2024-02-27',to:'2024-02-29'})
  assert.deepEqual(previousRange({from:'2027-01-01',to:'2027-01-01'}),{from:'2026-12-31',to:'2026-12-31'})
})

test('U30 · perubahan metrik aman untuk periode kosong',()=>{
  assert.equal(compareMetric(0,0),'Tetap')
  assert.equal(compareMetric(15000,0),'Sebelumnya 0')
  assert.equal(compareMetric(0,5000),'Turun 100%')
  assert.equal(compareMetric(9,8),'Naik 12,5%')
})

test('U30 · batas kalender WIB dan periode inklusif melewati tahun baru',()=>{
  assert.equal(todayWib(new Date('2026-12-31T16:59:59Z')),'2026-12-31')
  const today=todayWib(new Date('2026-12-31T17:00:00Z'))
  assert.equal(today,'2027-01-01')
  const custom={from:'2026-01-05',to:'2026-01-08'}
  assert.deepEqual(dateRange('Hari ini',today,custom),{from:today,to:today})
  assert.deepEqual(dateRange('Kemarin',today,custom),{from:'2026-12-31',to:'2026-12-31'})
  assert.deepEqual(dateRange('7 hari',today,custom),{from:'2026-12-26',to:today})
  assert.deepEqual(dateRange('30 hari',today,custom),{from:'2026-12-03',to:today})
  assert.deepEqual(dateRange('Bulan ini','2024-02-29',custom),{from:'2024-02-01',to:'2024-02-29'})
  assert.deepEqual(previousRange({...custom,channel:'pos',method:'cash'}),{from:'2026-01-01',to:'2026-01-04',channel:'pos',method:'cash'})
  assert.deepEqual(dateRange('Kustom',today,custom),custom)
})

test('U37 · grafik menempatkan omzet tengah malam pada jam nol, hari tanpa penjualan bernilai nol',()=>{
  const now=new Date('2026-12-15T19:00:00Z')
  const hours=hourlyRevenue([{hour:0,revenue:48500}],'2026-12-16',now)
  assert.deepEqual(hours,[{label:'00.00',revenue:48500},{label:'01.00',revenue:0},{label:'02.00',revenue:0}])
  assert.equal(hourlyRevenue([],'2026-12-15',now).length,24)
  const range={from:'2024-02-28',to:'2024-03-01'}
  const days=dailyRevenue([{day:'2024-02-29',revenue:80500}],range)
  assert.deepEqual(days.map(day=>day.revenue),[0,80500,0])
})
