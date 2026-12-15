import assert from 'node:assert/strict'
import test from 'node:test'
import { money } from '../../lib/warung.ts'
import { parseCatalog } from './catalog.ts'

test('katalog gagal tertutup untuk respons rusak atau nominal kehilangan presisi', () => {
  assert.throws(() => parseCatalog({ store: {}, products: [] }))
  assert.throws(() => money.parse('9007199254740993'))
  assert.equal(money.parse('1500'), 1500)
})
