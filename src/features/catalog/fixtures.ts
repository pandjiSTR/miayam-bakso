import type { Product } from './catalog.ts'
export const noodles = ['Mi kuning', 'Bihun', 'Sohun']
export const fillings = ['Sawi', ...noodles, 'Toge', 'Bawang goreng', 'Seledri']
const menu: [string, Product['category'], string, number, string, boolean][] = [
  ['MA01', 'Mi Ayam', 'Mi Ayam', 13000, 'mi-ayam', false],
  ['MA02', 'Mi Ayam', 'Mi Ayam Bakso Biasa', 16000, 'mi-ayam-bakso-biasa', false],
  ['MA03', 'Mi Ayam', 'Mi Ayam Bakso Urat', 17000, 'mi-ayam-bakso-urat', false],
  ['MA04', 'Mi Ayam', 'Mi Ayam Bakso Jumbo', 32000, 'mi-ayam-bakso-rudal', false],
  ['BK01', 'Bakso', 'Bakso Biasa', 16000, 'bakso-biasa', true],
  ['BK02', 'Bakso', 'Bakso Urat', 16000, 'bakso-urat', true],
  ['BK03', 'Bakso', 'Bakso Jumbo', 25000, 'bakso-rudal', true],
  ['MN01', 'Minuman', 'Air Mineral', 3000, 'air-mineral', false],
  ['MN02', 'Minuman', 'Teh Pucuk', 5000, 'teh-pucuk', false],
]

export const products: Product[] = menu.map(([code, category, name, price, image, required]) => ({
  code, category, name, price,
  id: crypto.randomUUID(), description: null, paperBowlFee: 1500,
  options: category === 'Minuman' ? [] : (required ? fillings : ['Sawi','Bawang goreng']).map(name => ({
    id: crypto.randomUUID(), name, group_name: noodles.includes(name) ? 'noodle' : 'garnish',
    default_selected: !required && name === 'Sawi',
  })),
  photo: `/images/${image}.jpg`,
  kind: category === 'Minuman' ? 'drink' : 'food',
  noodle_choice_required: required,
  available: true,
  bestseller: false,
}))
