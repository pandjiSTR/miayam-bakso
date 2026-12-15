import original from '../../../asset/logo/logo.png'
import { productPhoto } from './catalog'

export function ShopLogo({ path }: { path: string | null }) {
  const src = path ? productPhoto('', path) : original
  return (
    <img key={src} className="brand-logo" src={src} alt="" width="1254" height="1254"
      onError={event => {
        const image = event.currentTarget
        if (image.getAttribute('src') !== original) image.src = original
      }}
    />
  )
}
