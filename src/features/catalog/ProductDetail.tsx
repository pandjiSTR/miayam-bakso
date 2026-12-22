import { notify } from '@/components/Feedback'
import { useLayoutEffect, useRef, useState } from 'react'
import { Check, ZoomIn, Minus, Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatRupiah } from '@/lib/format'
import {
  chooseNoodles, initialLine, lineError, linePrice,
  toggleOption, type Filling, type Line,
} from '@/features/cart/line'
import { useWebCart } from '@/features/cart/webCart'
import type { Product } from './catalog'
import { Packaging } from '../cart/Packaging'
import { ProductPhoto } from './ProductPhoto'
import './detail.css'

const descriptions:Record<string,string>={
  MA01:'Mi dengan topping ayam. Pilih sawi dan bawang goreng sesuai selera.',
  MA02:'Mi ayam dengan tambahan bakso biasa. Sawi dan bawang goreng bisa dipilih gratis.',
  MA03:'Mi ayam dengan bakso urat untuk tekstur yang lebih kenyal.',
  MA04:'Mi ayam dengan bakso jumbo, pilihan untuk pencinta bakso berukuran besar.',
  BK01:'Bakso kuah klasik. Nikmati dengan mi pilihanmu atau tanpa mi.',
  BK02:'Bakso urat bertekstur kenyal. Pilih sendiri mi dan pelengkapnya.',
  BK03:'Bakso kuah ukuran jumbo dengan pilihan mi dan pelengkap sesuai selera.',
  MN01:'Air mineral kemasan untuk menemani pesananmu.',
  MN02:'Teh manis dalam kemasan untuk pendamping mi ayam atau bakso.',
}

type EditProps = { line: Line; update: (next: Line) => void }

function Options({ line, update, choices }: EditProps & { choices: readonly Filling[] }) {
  return (
    <div className="options">
      {choices.map((choice) => {
        const active = line.options.includes(choice)
        return (
          <button
            key={choice} type="button" aria-pressed={active}
            onClick={() => update(toggleOption(line, choice))}
          >
            {active && <Check size={16} strokeWidth={3} />}
            {choice}
          </button>
        )
      })}
    </div>
  )
}

export function FoodFields({ line, update }: EditProps) {
  const bakso = line.product.noodle_choice_required
  const options = line.product.options
  const noodles = options.filter(o => o.group_name === 'noodle').map(o => o.name)
  const fillings = options.filter(o => !bakso || o.group_name !== 'noodle').map(o => o.name)
  const error = lineError(line)
  return (
    <>
      {line.packaging !== 'none' && <Packaging fee={line.product.paperBowlFee} qty={line.qty}
        value={{packaging:line.packaging,cutlery:line.cutlery}} change={choice=>update({...line,...choice})}/>}
      {bakso && (
        <fieldset className="detail-group">
          <legend>Pilihan mi</legend>
          <div className="noodle-switch">
            {(['without', 'with'] as const).map((choice) => (
              <button
                type="button" key={choice} aria-pressed={line.noodleChoice === choice}
                onClick={() => update(chooseNoodles(line, choice))}
              >
                {choice === 'without' ? 'Tanpa mi' : 'Dengan mi'}
              </button>
            ))}
          </div>
          {line.noodleChoice === 'with' && <Options line={line} update={update} choices={noodles} />}
          {error && line.packaging!==null && <p role="status" className="mt-2 text-sm text-muted-foreground">{error}</p>}
        </fieldset>
      )}
      <fieldset className="detail-group">
        <legend>{bakso ? 'Pelengkap gratis' : 'Isian'}</legend>
        {!bakso && <p className="text-sm text-muted-foreground">Bisa pilih lebih dari satu · Gratis</p>}
        <Options line={line} update={update} choices={fillings} />
      </fieldset>
      <div className="detail-group">
        <label htmlFor="catatan" className="font-bold">Catatan <span className="text-sm font-normal">(opsional)</span></label>
        <textarea
          id="catatan" rows={2} value={line.note} placeholder="Contoh, tanpa kecap…"
          className="mt-2 block w-full resize-y rounded-lg border bg-muted p-3"
          onChange={(e) => update({ ...line, note: e.target.value })}
        />
      </div>
    </>
  )
}

type DetailProps = {
  product: Product
  draft?: Line
  editIndex?: number
  onDismiss: () => void
}

export function ProductDetail({ product, draft, editIndex, onDismiss }: DetailProps) {
  const service = useWebCart((s) => s.service)
  const add = useWebCart((s) => s.add)
  const replace = useWebCart((s) => s.replace)
  const [line, update] = useState(() => draft ?? initialLine(product, service))
  const zoom=useRef<HTMLDialogElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const error = lineError(line)

  useLayoutEffect(() => {
    const panel = dialog.current
    panel?.showModal()
    return () => panel?.close()
  }, [])

  return (
    <dialog
      ref={dialog} aria-labelledby="nama-menu" className="detail"
      onCancel={(event) => { event.preventDefault(); onDismiss() }}
      onClick={(event) => { if (event.target === event.currentTarget) onDismiss() }}
    >
      <div className="detail-body">
        <div className="flex h-12 shrink-0 items-center justify-end px-2">
          <span className="absolute left-1/2 h-1.5 w-12 -translate-x-1/2 rounded-full bg-zinc-300" />
          <button className="grid size-11 place-items-center rounded-full hover:bg-muted" type="button"
            aria-label="Tutup detail" onClick={onDismiss}>
            <X />
          </button>
        </div>
        <div className="detail-scroll">
          <div className="detail-image relative" data-wrap={line.packaging!=='none'} data-kind={product.kind}><ProductPhoto product={product} detail />
            {product.photo && <button aria-label="Perbesar foto produk" className="absolute right-2 bottom-2 grid size-11 place-items-center rounded-full bg-black/65 text-white" onClick={()=>zoom.current?.showModal()}><ZoomIn/></button>}
          </div>
          {product.photo && <dialog className="photo-zoom" ref={zoom} aria-label={'Foto '+product.name}>
            <button aria-label="Tutup foto" onClick={()=>zoom.current?.close()}><img src={product.photo} alt={product.name}/><X/></button>
          </dialog>}
          <div className="px-5 sm:px-6">
            <div className="detail-intro">
              <h2 id="nama-menu" className="text-2xl leading-tight tracking-tight sm:text-3xl">{product.name}</h2>
              {(product.description || descriptions[product.code]) && <p className="hint">{product.description || descriptions[product.code]}</p>}
              <p className="mt-1 text-lg font-semibold">{formatRupiah(product.price)}</p>
            </div>
            {product.kind === 'food' && <><FoodFields line={line} update={update} />
              <button className="text-action mb-3" onClick={()=>{
                const {options,noodleChoice}=initialLine(product,service)
                update({...line,options,noodleChoice})
              }}>Kembalikan isian awal</button></>}
          </div>
        </div>
        <div className="detail-actions">
          <div className="quantity">
            <button type="button" aria-label="Kurangi jumlah" disabled={line.qty <= 1}
              onClick={() => update({ ...line, qty: line.qty - 1 })}><Minus size={19} /></button>
            <output aria-label="Jumlah">{line.qty}</output>
            <button type="button" aria-label="Tambah jumlah"
              onClick={() => update({ ...line, qty: line.qty + 1 })}><Plus size={19} /></button>
          </div>
          <Button disabled={Boolean(error)} onClick={() => {
            const saved = { ...line, note: line.note.trim() }
            if (editIndex === undefined) add(saved)
            else replace(editIndex, saved)
            notify(editIndex===undefined?'Menu masuk keranjang':'Keranjang diperbarui')
            onDismiss()
          }}>
            <span aria-live="polite">{line.packaging===null?'Pilih kemasan':editIndex === undefined ? 'Tambah' : 'Simpan'} · {formatRupiah(linePrice(line))}</span>
          </Button>
        </div>
      </div>
    </dialog>
  )
}
