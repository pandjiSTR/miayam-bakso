export const locale = 'id-ID'
export const timeZone = 'Asia/Jakarta'

const integer = new Intl.NumberFormat(locale)
const clock = new Intl.DateTimeFormat(locale, {
  timeZone,
  hourCycle: 'h23',
  hour: '2-digit',
  minute: '2-digit',
})
const calendar = new Intl.DateTimeFormat(locale, {
  timeZone,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export function formatRupiah(amount: number | bigint) {
  if (amount < 0 || (typeof amount === 'number' && !Number.isSafeInteger(amount))) {
    throw new RangeError('Nominal harus berupa rupiah bulat nonnegatif dengan presisi utuh.')
  }

  return `Rp${integer.format(amount === 0 ? 0 : amount)}`
}

export function formatTimeWib(date: Date) {
  return `${clock.format(date)} WIB`
}

export function formatDateWib(date: Date) {
  return calendar.format(date)
}
