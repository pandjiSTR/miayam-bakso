import { formatRupiah as rp } from '@/lib/format'

export function CashInput({total,cash,change}:{total:number;cash:string;change:(value:string)=>void}) {
  const difference=Number(cash)-total
  const amounts=Array.from(new Set([20000,50000,100000,
    ...[10000,20000,50000,100000].map(step=>Math.ceil(total/step)*step)]))
    .filter(n=>Number.isSafeInteger(n) && n!==total && (n>total || n===20000))
    .sort((a,b)=>a-b).slice(0,3)
  return <div className="cash-input">
    <label>Uang diterima (Rp)
      <input inputMode="numeric" autoComplete="off" value={cash}
        onChange={e=>change(e.target.value.replace(/\D/g,''))}/>
    </label>
    <div className="cash-shortcuts">
      <button type="button" onClick={()=>change(String(total))}>Uang pas</button>
      {amounts.map(n=><button key={n} type="button" aria-pressed={cash===String(n)} onClick={()=>change(String(n))}>{rp(n)}</button>)}
    </div>
    <strong role="status" data-short={difference<0}>
      {!Number.isSafeInteger(Number(cash))?'Periksa nominal':(difference<0?'Kurang ':'Kembalian ')+rp(Math.abs(difference))}
    </strong>
  </div>
}
