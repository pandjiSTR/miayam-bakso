import { z } from 'zod'
import { endpoint, money } from '../../lib/warung.ts'

export const chickenCategory = '10000000-0000-4000-8000-000000000001'
export function chickenOption(option:{id:string;name:string}) {
  return option.id==='20000000-0000-4000-8000-000000000001' || option.id==='20000000-0000-4000-8000-000000000006'
    || ['sawi','bawang goreng'].includes(option.name.toLowerCase())
}
export const brand = 'Mie Ayam Bakso Pak Dodo'
export const methodSchema = z.enum(['qris', 'transfer', 'cash'])
const photoFiles: Record<string, string> = {
  MA01: 'mi-ayam', MA02: 'mi-ayam-bakso-biasa', MA03: 'mi-ayam-bakso-urat', MA04: 'mi-ayam-bakso-rudal',
  BK01: 'bakso-biasa', BK02: 'bakso-urat', BK03: 'bakso-rudal', MN01: 'air-mineral', MN02: 'teh-pucuk',
}
const kind = z.enum(['food', 'drink'])
const option = z.object({
  id: z.uuid(), name: z.string(), group_name: z.enum(['noodle','garnish']), default_selected: z.boolean(),
})
const product = z.object({
  id: z.uuid(), code: z.string(), name: z.string(), category_id: z.uuid(), kind,
  available: z.boolean(), bestseller: z.boolean(), recommended:z.boolean().optional(), position:z.int().optional(), noodle_choice_required: z.boolean(),
  options: z.array(option), description: z.string().nullable(), price: money, photo_path: z.string().nullable(),
})
export const catalogSchema = z.object({
  store: z.object({
    name: z.string(), address: z.string().nullable(), whatsapp: z.string().nullable(), logo_path: z.string().nullable(),
    lat: z.number().min(-90).max(90).nullable(), lng: z.number().min(-180).max(180).nullable(),
    hours:z.record(z.string(),z.string()).optional(),today:z.string().optional(),busy:z.boolean().optional(),
    pause_until:z.iso.datetime({offset:true}).nullish(),pause_reason:z.string().nullish(),thanks:z.string().nullish(),
    open: z.boolean(), opens_at: z.string(), closes_at: z.string(), delivery_enabled: z.boolean(),
    paper_bowl_fee: money, min_food_qty: z.int().positive(), eta_minutes: z.int().positive().nullable(),
  }),
  categories: z.array(z.object({ id: z.uuid(), name: z.string(), kind })),
  products: z.array(product), methods: z.array(methodSchema),
  rates: z.array(z.object({ min_m: z.int(), max_m: z.int().positive(), fee: money })).min(1),
})

export function productPhoto(code: string, path: string | null) {
  if (path) return endpoint + '/storage/v1/object/public/product-photos/' + path.split('/').map(encodeURIComponent).join('/')
  return photoFiles[code] ? '/images/' + photoFiles[code] + '.jpg' : ''
}

export function parseCatalog(value: unknown) {
  const {store, categories, products, methods, rates} = catalogSchema.parse(value)
  const pin = store.lat !== null && store.lng !== null ? {lat: store.lat, lng: store.lng} : null
  const shop = {
    ...store, pin, delivery: store.delivery_enabled && Boolean(pin),
    opens: store.opens_at.slice(0,5).replace(':','.'),
    closes: store.closes_at.slice(0,5).replace(':','.'),
    radius: Math.max(...rates.map(r => r.max_m)),
  }
  return {
    shop, categories: ['Semua', ...categories.map(c => c.name)], rates, methods,
    products: categories.flatMap(c => products.filter(p => p.category_id === c.id && p.kind === c.kind)
      .map(p => ({
        ...p, category: c.name,
        options: c.id === chickenCategory || c.name.toLowerCase()==='mi ayam'
          ? p.options.filter(chickenOption) : p.options,
        paperBowlFee: store.paper_bowl_fee,
        photo: productPhoto(p.code, p.photo_path),
      }))),
  }
}
export type Catalog = ReturnType<typeof parseCatalog>
export type Product = Omit<Catalog['products'][number], 'category_id' | 'photo_path'>
