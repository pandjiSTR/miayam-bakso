import { createClient } from '@supabase/supabase-js'
import { ApiError, endpoint, publicKey, requestEdge } from '@/lib/warung'

export const client = endpoint && publicKey ? createClient(endpoint,publicKey,{
  auth: {detectSessionInUrl:false, storageKey:'pak-dodo.owner.'+endpoint},
}) : null

type Operation = 'admin_message' | 'list_orders' | 'get_admin_order' | 'set_payment_status' | 'set_order_status'
  | 'save_settings' | 'save_catalog' | 'create_pos_sale' | 'get_sales_summary'

export function message(error:unknown) {
  return error instanceof ApiError ? error.message : 'Permintaan gagal. Periksa koneksi dan coba lagi.'
}

export async function admin(op:Operation, body:object, signal?:AbortSignal) {
  const session = (await client?.auth.getSession())?.data.session
  if (!session) throw new ApiError(403,'Masuk kembali untuk melanjutkan.')
  try {
    return await requestEdge(op,body,{Authorization:'Bearer '+session.access_token},signal)
  } catch (e) {
    if (e instanceof ApiError && [401,403].includes(e.status) && !signal?.aborted) {
      window.dispatchEvent(new Event('owner-denied'))
    }
    throw e
  }
}

export async function upload(file:File, qr=false) {
  const ext = new Map([['image/png','png'],['image/jpeg','jpg'],['image/webp','webp']]).get(file.type)
  if (!ext || file.size > (qr ? 2 : 5)*1024**2) {
    throw new ApiError(400,'Gunakan PNG, JPEG atau WebP maksimal '+(qr ? '2' : '5')+' MB.')
  }
  const path = crypto.randomUUID()+'.'+ext
  const result = await client?.storage.from(qr ? 'qris-demo' : 'product-photos').upload(path,file)
  if (!result || result.error) throw new ApiError(400,'Gambar gagal diunggah. Periksa berkas dan coba lagi.')
  return path
}
