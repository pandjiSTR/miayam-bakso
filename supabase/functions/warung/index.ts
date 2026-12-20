const routes = new Map([
  ['get_reviews','public'], ['guest_message','guest'], ['admin_message','admin'],
  ['get_catalog', 'public'], ['quote_delivery', 'public'],
  ['create_order', 'guest'], ['get_guest_order', 'guest'], ['report_payment', 'guest'],
  ['list_orders', 'admin'], ['get_admin_order', 'admin'], ['create_pos_sale', 'admin'],
  ['set_order_status', 'admin'], ['set_payment_status', 'admin'], ['save_catalog', 'admin'],
  ['save_settings', 'admin'], ['get_sales_summary', 'admin'],
])

const base = Deno.env.get('SUPABASE_URL')!
// Supabase hosted menyediakan kamus kunci. Lingkungan lokal lama memakai JWT service_role.
function serverKey(): string {
  const keys: unknown = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}')
  if (keys && typeof keys === 'object' && 'default' in keys &&
      typeof keys.default === 'string' && keys.default.startsWith('sb_secret_')) {
    return keys.default
  }
  const legacy = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!legacy) throw new Error('Kunci server belum tersedia.')
  return legacy
}
const key = serverKey()
const service: Record<string, string> = { apikey: key, 'Content-Type': 'application/json' }
if (!key.startsWith('sb_secret_')) service.Authorization = 'Bearer ' + key
const headers = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info, x-order-token',
}
const reply = (value: unknown, status = 200) => Response.json(value, { status, headers })
const invalid = () => reply({ error: 'Periksa kembali data yang dikirim.' }, 400)
const denied = () => reply({ error: 'Akses tidak tersedia.' }, 403)
const unavailable = () => reply({ error: 'Layanan belum tersedia. Coba lagi.' }, 503)

// Nominal bigint dikirim sebagai teks. Tolak angka yang sudah kehilangan presisi di JS.
function parseValue(_key: string, value: unknown): unknown {
  if (typeof value === 'number' && (!Number.isFinite(value) ||
      (Number.isInteger(value) && !Number.isSafeInteger(value)))) {
    throw new SyntaxError('Angka di luar batas aman.')
  }
  return value
}

async function proof(token: string) {
  const bytes = Uint8Array.from(token.match(/../g)!, hex => parseInt(hex, 16))
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

// Tautan singkat hanya untuk snapshot QR milik pesanan yang sudah diotorisasi.
async function signQr(path: string) {
  const object = path.split('/').map(encodeURIComponent).join('/')
  const response = await fetch(base + '/storage/v1/object/sign/qris-demo/' + object, {
    method: 'POST', headers: service, body: JSON.stringify({ expiresIn: 120 }),
  })
  if (!response.ok) return null
  const { signedURL } = await response.json()
  return typeof signedURL === 'string' && signedURL.startsWith('/object/sign/qris-demo/')
    ? '/storage/v1' + signedURL : null
}

// Pelanggan dan pemilik mengirim JPEG hasil kompresi kanvas, tanpa metadata asli.
function validPhoto(value:unknown) {
  if (typeof value !== 'string' || value.length > 524288 || !value.startsWith('/9j/')) return false
  try {
    const bytes = atob(value)
    if (!bytes.endsWith('\xff\xd9')) return false
    const word = (i:number) => bytes.charCodeAt(i)*256 + bytes.charCodeAt(i+1)
    for (let i=2; i+9<bytes.length && bytes.charCodeAt(i)===255;) {
      const marker=bytes.charCodeAt(i+1)
      const length=word(i+2)
      if (length<2 || i+2+length>=bytes.length) return false
      if (marker===192 || marker===194) {
        return length>=11 && word(i+5)>0 && word(i+5)<=1600 && word(i+7)>0 && word(i+7)<=1600
          && bytes.includes('\xff\xda',i+length+2)
      }
      i+=2+length
    }
  } catch { return false }
  return false
}

Deno.serve(async (request: Request) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  const url = new URL(request.url)
  const op = url.pathname.split('/').at(-1) ?? ''
  const role = routes.get(op)
  if (!role || request.method !== 'POST' || url.search) return invalid()
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return invalid()
  try {
    const raw = await request.text()
    const acceptsImage = ['report_payment','guest_message','admin_message'].includes(op)
    if (raw.length > (acceptsImage ? 530000 : 65536)) return invalid()
    const input: unknown = JSON.parse(raw, parseValue)
    if (!input || typeof input !== 'object' || Array.isArray(input)) return invalid()
    if (acceptsImage && 'photo' in input && !validPhoto(input.photo)) {
      return reply({error:'Gambar tidak dapat dibaca. Pilih gambar lain.'},400)
    }
    const args: Record<string, unknown> = { p: input }
    if (role === 'guest') {
      const token = request.headers.get('x-order-token')
      if (!token || !/^[0-9a-f]{64}$/.test(token)) return denied()
      args.proof = await proof(token)
    }
    if (role === 'admin') {
      const auth = request.headers.get('authorization')
      if (!auth?.startsWith('Bearer ')) return denied()
      const user = await fetch(base + '/auth/v1/user', { headers: { apikey: key, Authorization: auth } })
      if (!user.ok) return user.status >= 500 ? unavailable() : denied()
      const { id } = await user.json()
      if (typeof id !== 'string') return denied()
      args.actor = id
    }
    const response = await fetch(base + '/rest/v1/rpc/' + op, {
      method: 'POST', headers: { ...service, 'Content-Profile': 'api' }, body: JSON.stringify(args),
    })
    if (response.status >= 500) return unavailable()
    const result = await response.json()
    if (!response.ok) {
      if (result.code === '42501') return denied()
      if (result.code === 'P0001') return reply({ error: result.message.replace('QRIS simulasi','QRIS') }, 409)
      return invalid()
    }
    if (result?.instructions?.qr_path) {
      const path = result.instructions.qr_path
      delete result.instructions.qr_path
      result.instructions.qr_url = await signQr(path).catch(() => null)
    }
    return reply(result, result?.error ? 409 : 200)
  } catch (error) {
    return error instanceof SyntaxError ? invalid() : unavailable()
  }
})
