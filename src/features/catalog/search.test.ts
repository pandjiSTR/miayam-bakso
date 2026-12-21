import { test } from 'node:test'
import assert from 'node:assert/strict'
import { matchesMenu } from './search.ts'

test('Pencarian mi, urutan kata dan salah ketik',()=>{
  for(const q of ['MIE ayam','urat bakso','bakos','baksso','bakso urtA','bkso','mI']) assert.ok(matchesMenu('Mi Ayam Bakso Urat',q),q)
  assert.equal(matchesMenu('Air Mineral','Mie'),false)
  for(const q of ['teh','ayam','mie','bakso jumbo']) assert.equal(matchesMenu('Bakso Urat',q),false)
})
