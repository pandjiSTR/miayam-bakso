import { create } from 'zustand'
import { addLine, mergeLines, switchPackaging, type Line, type Service } from './line.ts'
import { initialDestination, type Contact, type Destination, type Method, type Pin } from './estimate.ts'
import { loadPending, type Pending } from '../orders/localOrders.ts'

type Draft = {
  lines: Line[]
  service: Service
  reviewPackaging: boolean
  contact: Contact
  destination: Destination
  method: Method | null
  pending: Pending | null
  revised: boolean
}

function newDraft(): Draft {
  return {
    lines: [], service: 'dine_in', reviewPackaging: false, contact: { name: '', phone: '' },
    destination: initialDestination(), method: null, pending: null, revised: false,
  }
}

type WebCart = Draft & {
  selectService: (service: Service) => void
  confirmPackaging: () => void
  add: (line: Line) => void
  replace: (index: number, next: Line | null) => void
  setContact: (contact: Partial<Contact>) => void
  setMethod: (method: Method) => void
  movePin: (pin: Pin | null) => void
  setDestination: (patch: Partial<Omit<Destination, 'pin'>>) => void
  reorder:(lines:Line[],service:Service)=>void
  reset: () => void
}

export const useWebCart = create<WebCart>((set) => ({
  ...newDraft(), pending: loadPending(),
  selectService: (service) => set((state) => {
    if (state.pending || service === state.service) return state
    const switched = service === 'dine_in' || state.service === 'dine_in'
    const lines = switched ? switchPackaging(state.lines,service) : state.lines
    return {
      service, lines, destination: initialDestination(),
      reviewPackaging: service !== 'dine_in' && (state.reviewPackaging ||
        (switched && lines.some((l) => l.product.kind === 'food'))),
    }
  }),
  confirmPackaging: () => set({ reviewPackaging: false }),
  add: (line) => set((s) => s.pending ? s : {
    destination: { ...s.destination, quote: null, confirmed: false },
    lines: addLine(s.lines, line) }),
  replace: (index, next) => set((s) => {
    if (s.pending || !s.lines[index]) return s
    const lines = s.lines.slice()
    if (next) lines[index] = next
    else lines.splice(index, 1)
    if (!lines.length) return { ...newDraft(), service: s.service }
    return {
      destination: { ...s.destination, quote: null, confirmed: false },
      lines: mergeLines(lines),
      reviewPackaging: s.reviewPackaging && lines.some((l) => l.product.kind === 'food'),
    }
  }),
  setContact: (contact) => set((s) => ({ contact: { ...s.contact, ...contact } })),
  setMethod: (method) => set({ method }),
  movePin: (pin) => set((s) => ({ destination: { ...s.destination, pin, quote: null, confirmed: false, failed: false } })),
  setDestination: (patch) => set((s) => ({
    destination: { ...s.destination, ...patch, ...(patch.failed ? { confirmed: false, quote: null } : {}) },
  })),
  reorder:(lines,service)=>set(s=>s.pending?s:{...newDraft(),service,lines:mergeLines(lines),
    reviewPackaging:service!=='dine_in' && lines.some(l=>l.product.kind==='food')}),
  reset: () => set(newDraft()),
}))
