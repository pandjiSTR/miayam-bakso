import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'

for (const hosted of [true, false]) {
  test(`Header fungsi warung dengan kunci ${hosted ? 'hosted' : 'lokal lama'}`, async t => {
    const key = hosted ? 'sb_secret_uji' : 'jwt.simulasi.lokal'
    const base = 'https://warung.invalid'
    const env = {
      SUPABASE_URL: base,
      SUPABASE_SERVICE_ROLE_KEY: hosted ? undefined : key,
      SUPABASE_SECRET_KEYS: hosted ? JSON.stringify({ default: key }) : undefined,
    }
    let handler
    globalThis.Deno = { env: { get: name => env[name] }, serve: fn => { handler = fn } }
    t.after(() => { delete globalThis.Deno })
    const calls = []
    t.mock.method(globalThis, 'fetch', async (url, init) => {
      calls.push({ url, headers: new Headers(init.headers), body: init.body })
      return Response.json(url.endsWith('/user') ? { id: 'pemilik' } : {})
    })
    await import(`../supabase/functions/warung/index.ts?hosted=${hosted}`)
    const invoke = (route, headers, data={}) => handler(new Request(base + '/functions/v1/warung/' + route, {
      method: 'POST', body: JSON.stringify(data), headers: { 'Content-Type': 'application/json', ...headers },
    }))
    assert.equal((await invoke('list_orders')).status, 403)
    assert.equal(calls.length, 0)
    assert.equal((await invoke('get_catalog')).status, 200)
    assert.equal((await invoke('list_orders', { Authorization: 'Bearer sesi' })).status, 200)
    assert.deepEqual(calls.map(c => c.url), [
      base + '/rest/v1/rpc/get_catalog', base + '/auth/v1/user', base + '/rest/v1/rpc/list_orders',
    ])
    for (const c of calls) assert.equal(c.headers.get('apikey'), key)
    for (const c of [calls[0], calls[2]]) {
      assert.equal(c.headers.get('Authorization'), hosted ? null : 'Bearer ' + key)
      assert.equal(c.headers.get('Content-Profile'), 'api')
    }
    assert.equal(calls[1].headers.get('Authorization'), 'Bearer sesi')
    assert.equal(JSON.parse(calls[2].body).actor, 'pemilik')
    const guest = {'X-Order-Token':'ab'.repeat(32)}
    const photo = readFileSync('public/images/mi-ayam.jpg').toString('base64')
    const payload = {id:crypto.randomUUID(),photo}
    assert.equal((await invoke('report_payment',{},payload)).status,403)
    assert.equal((await invoke('admin_message',{},payload)).status,403)
    assert.equal((await invoke('report_payment',guest,{photo:'teks'})).status,400)
    assert.equal((await invoke('report_payment',guest,{photo:photo.repeat(2)})).status,400)
    assert.equal((await invoke('report_payment',guest,payload)).status,200)
    assert.equal(JSON.parse(calls.at(-1).body).p.photo,photo)
    assert.equal((await invoke('guest_message',guest,{...payload,kind:'chat'})).status,200)
    assert.equal((await invoke('get_reviews')).status,200)
  })
}
