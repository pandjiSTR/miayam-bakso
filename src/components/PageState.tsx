import { ArrowLeft, RefreshCw } from 'lucide-react'
import { Link } from 'react-router'
import { Button, buttonVariants } from '@/components/ui/button'

type PageStateProps =
  | { status: 'loading' }
  | { status: 'error'; onRetry: () => void }
  | { status: 'empty'; title: string; message?: string }

export function PageState(props: PageStateProps) {
  if (props.status === 'loading') {
    return <div className="page-skeleton" role="status">
      <span className="sr-only">Memuat halaman…</span>
      <div/><div/><div/><div/><div/><div/>
    </div>
  }

  const failed = props.status === 'error'
  const title = failed ? 'Halaman gagal dimuat' : props.title

  return (
    <section className="flex min-h-[80dvh] flex-col items-center justify-center gap-4 px-5 text-center">
      <title>{`${title} · Mie Ayam Bakso Pak Dodo`}</title>
      <h1 className="text-3xl tracking-tight">{title}</h1>
      {failed ? (
        <>
          <p role="alert" className="text-muted-foreground">
            Periksa koneksi internet, lalu coba lagi.
          </p>
          <Button onClick={props.onRetry}>
            <RefreshCw aria-hidden="true" /> Coba lagi
          </Button>
        </>
      ) : (
        <p className="text-muted-foreground">
          {props.message ?? 'Halaman ini sedang disiapkan.'}
        </p>
      )}
      <Link to="/" className={buttonVariants({ variant: 'ghost' })}>
        <ArrowLeft aria-hidden="true" /> Kembali ke beranda
      </Link>
    </section>
  )
}

export function NotFound() {
  return (
    <PageState
      status="empty"
      title="Halaman tidak ditemukan"
      message="Periksa kembali alamat halaman."
    />
  )
}
