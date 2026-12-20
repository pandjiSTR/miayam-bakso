import { z } from 'zod'

const local = ['localhost','127.0.0.1'].includes(new URL(import.meta.url).hostname)
export const endpoint = (import.meta.env?.VITE_SUPABASE_URL ||
  (local ? 'http://127.0.0.1:54321' : '')).replace(/\/$/, '')
export const publicKey = import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY
export const money = z.string().regex(/^\d+$/).transform(Number).pipe(z.int().nonnegative())

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

type Operation = 'guest_message' | 'get_reviews' | 'get_catalog' | 'quote_delivery' | 'create_order' | 'get_guest_order' | 'report_payment'

export async function api(op: Operation, body: object = {}, token?: string, signal?: AbortSignal): Promise<unknown> {
  return requestEdge(op,body,token ? { 'X-Order-Token': token } : {},signal)
}

export async function requestEdge(op:string,body:object,headers:Record<string,string>,signal?:AbortSignal):Promise<unknown> {
  if (!endpoint) throw new Error('Layanan belum dikonfigurasi.')
  const response = await fetch(endpoint + '/functions/v1/warung/' + op, {
    method: 'POST', cache: 'no-store', referrerPolicy: 'no-referrer', redirect: 'error',
    signal: AbortSignal.any([AbortSignal.timeout(15000), ...(signal ? [signal] : [])]),
    headers: {
      'Content-Type': 'application/json',
      ...(publicKey ? { apikey: publicKey } : {}),
      ...headers,
    },
    body: JSON.stringify(body),
  })
  const data: unknown = await response.json()
  if (!response.ok) {
    const failure = z.object({ error: z.string() }).safeParse(data)
    throw new ApiError(response.status, failure.success ? failure.data.error : 'Permintaan gagal. Coba lagi.')
  }
  return data
}
