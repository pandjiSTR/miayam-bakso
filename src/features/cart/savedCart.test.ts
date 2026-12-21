import {test} from 'node:test'
import assert from 'node:assert/strict'
import {products} from '../catalog/fixtures.ts'
import {initialLine} from './line.ts'
import {encodeCart,decodeCart} from './savedCart.ts'

const mi=products.find(p=>p.code==='MA01')!
const draft={service:'pickup' as const,reviewPackaging:true,revised:false,
  lines:[{...initialLine(mi,'pickup'),qty:2,note:'Catatan privat',packaging:'paper_bowl' as const}]}
const encoded=encodeCart({...draft})

test('Keranjang tersimpan tanpa catatan, kontak dan alamat',()=>{
  const extra={...draft,contact:{phone:'KONTAK'},destination:{address:'ALAMAT'},method:'qris'}
  assert.equal(encodeCart(extra),encoded)
  assert.equal(encoded.includes('Catatan privat'),false)
  const restored=decodeCart(encoded,products)
  assert.deepEqual(restored,{...draft,lines:draft.lines.map(l=>({...l,note:''}))})
})

test('Keranjang mengikuti harga, stok dan ketersediaan dari katalog terbaru',()=>{
  const changed=decodeCart(encoded,[{...mi,price:15000,available:false}])
  assert.equal(changed?.revised,true)
  assert.equal(changed?.lines[0]?.product.price,15000)
  assert.equal(changed?.lines[0]?.product.available,false)
  assert.deepEqual(decodeCart(encoded,[])?.lines,[])
  assert.equal(decodeCart('rusak',products),undefined)
})
