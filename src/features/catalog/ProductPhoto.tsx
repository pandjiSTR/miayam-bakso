import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import type { Product } from './catalog'

export function ProductPhoto({ product, detail = false }: { product: Product; detail?: boolean }) {
  const [failed, setFailed] = useState(false)
  if (failed || !product.photo) {
    return (
      <span className="flex h-full flex-col items-center justify-center gap-2 bg-muted text-xs text-muted-foreground">
        <ImageOff />Foto belum tersedia
        {detail && product.photo && (
          <button type="button" className="min-h-11 px-4 font-bold text-primary" onClick={() => setFailed(false)}>
            Coba lagi
          </button>
        )}
      </span>
    )
  }
  return (
    <img
      src={product.photo} alt="" loading="lazy" decoding="async"
      width={product.kind === 'drink' ? 1536 : 1254} height={product.kind === 'drink' ? 1024 : 1254}
      className="h-full w-full object-cover"
      onError={() => setFailed(true)}
    />
  )
}
