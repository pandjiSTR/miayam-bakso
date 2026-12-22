import { test } from 'node:test'
import assert from 'node:assert/strict'
import { products } from '../catalog/fixtures.ts'
import { repeatLines } from './reorder.ts'
import type { Order } from './localOrders.ts'

const mi=products.find(p=>p.code==='MA01')!
const order:Pick<Order,'items'>={items:[{
  product_id:mi.id,product_name:mi.name,qty:2,unit_price:10000,packaging_unit_fee:0,
  selected_options:mi.options,note:'Pisah sambal',noodle_choice:null,packaging:'plastic',
}]}

test('Pesan lagi memakai harga terbaru dan mempertahankan isian, jumlah dan catatan',()=>{
  const result=repeatLines(order,{products})
  assert.deepEqual(result.lines,[{
    product:mi,cutlery:false,qty:2,note:'Pisah sambal',options:['Sawi','Bawang goreng'],noodleChoice:null,packaging:'plastic',
  }])
  assert.equal(result.lines?.[0]?.product.price,13000)
})

test('Pesan lagi menolak menu yang dihapus, habis atau isiannya berubah',()=>{
  assert.ok(repeatLines(order,{products:[]}).error)
  assert.ok(repeatLines(order,{products:[{...mi,available:false}]}).error)
  const options=mi.options.map(o=>({...o,id:crypto.randomUUID()}))
  assert.ok(repeatLines(order,{products:[{...mi,options}]}).error)
})
