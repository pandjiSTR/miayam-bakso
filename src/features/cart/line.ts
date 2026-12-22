import type { Product } from '../catalog/catalog.ts'

export type Service = 'dine_in' | 'pickup' | 'delivery'
export type Filling = string

export const cutleryPrice = 1000
export type Wrap = { packaging: 'plastic' | 'paper_bowl'; cutlery: boolean }

export type Line = {
  product: Product
  noodleChoice: 'with' | 'without' | null
  options: Filling[]
  packaging: 'none' | Wrap['packaging'] | null
  cutlery: boolean
  note: string
  qty: number
}

export function initialLine(product: Product, service: Service): Line {
  const food = product.kind === 'food'
  return {
    product,
    noodleChoice: null,
    options: product.options.filter(o => o.default_selected && (!product.noodle_choice_required || o.group_name !== 'noodle')).map(o => o.name),
    packaging: food && service !== 'dine_in' ? null : 'none',
    cutlery: false,
    note: '',
    qty: 1,
  }
}

function isNoodle(line: Line, name: string) {
  return line.product.options.some(o => o.name === name && o.group_name === 'noodle')
}

export function chooseNoodles(line: Line, choice: 'with' | 'without'): Line {
  return {
    ...line,
    noodleChoice: choice,
    options: choice === 'with' ? line.options : line.options.filter((opt) => !isNoodle(line, opt)),
  }
}

export function toggleOption(line: Line, option: Filling): Line {
  const selected = new Set(line.options)
  if (selected.has(option)) selected.delete(option)
  else selected.add(option)
  return { ...line, options: line.product.options.map(o => o.name).filter((opt) => selected.has(opt)) }
}

export function lineError(line: Line) {
  if (!line.product.available) return 'Menu ini sudah habis.'
  if (line.packaging === null) return 'Pilih kemasan.'
  if (line.cutlery && (line.product.kind !== 'food' || line.packaging === 'none')) return 'Alat makan hanya untuk makanan bungkus.'
  if (line.options.some(name => !line.product.options.some(o => o.name === name))) return 'Periksa kembali isian.'
  if (!line.product.noodle_choice_required && line.noodleChoice !== null) return 'Periksa kembali pilihan mi.'
  if (line.product.noodle_choice_required) {
    if (!line.noodleChoice) return 'Pilih Tanpa mi atau Dengan mi.'
    if (line.noodleChoice === 'with' && !line.options.some(name => isNoodle(line, name))) {
      return 'Pilih minimal satu jenis mi.'
    }
    if (line.noodleChoice === 'without' && line.options.some(name => isNoodle(line, name))) {
      return 'Hapus pilihan jenis mi.'
    }
  }
  return null
}

export function linePrice(line: Line) {
  const fee = line.packaging === 'paper_bowl' ? line.product.paperBowlFee : 0
  return (line.product.price + fee + (line.cutlery ? cutleryPrice : 0)) * line.qty
}

export function addLine(lines: Line[], line: Line) {
  if (lineError(line) || !Number.isSafeInteger(line.qty) || line.qty < 1) return lines
  const same = lines.find((item) =>
    item.product.code === line.product.code && item.noodleChoice === line.noodleChoice &&
    item.packaging === line.packaging && item.cutlery === line.cutlery && item.note === line.note &&
    item.options.length === line.options.length && line.options.every((opt) => item.options.includes(opt)),
  )
  if (!same) return [...lines, line]
  return lines.map((item) => item === same ? { ...item, qty: item.qty + line.qty } : item)
}

// Penggantian layanan dan penyuntingan boleh mempertahankan baris yang perlu diperbaiki.
export function mergeLines(lines: Line[]) {
  return lines.reduce<Line[]>((items,line) => {
    const combined = addLine(items,line)
    return combined === items ? [...items,line] : combined
  }, [])
}

export function switchPackaging(lines: Line[], service: Service, choice?: Wrap) {
  return mergeLines(lines.map(line => {
    const wrap = service !== 'dine_in' && line.product.kind === 'food'
    return {...line, packaging: wrap ? choice?.packaging ?? null : 'none', cutlery: wrap && !!choice?.cutlery}
  }))
}

export function orderItems(lines: Line[]) {
  return lines.map(l => {
    if (l.packaging === null) throw new Error('Pilih kemasan.')
    return {
      product_id: l.product.id, qty: l.qty, noodle_choice: l.noodleChoice,
      option_ids: l.product.options.filter(o => l.options.includes(o.name)).map(o => o.id),
      packaging: l.packaging, ...(l.cutlery ? {cutlery:true} : {}), note: l.note.trim() || null, unit_price: String(l.product.price),
      packaging_unit_fee: String(l.packaging === 'paper_bowl' ? l.product.paperBowlFee : 0),
    }
  })
}
