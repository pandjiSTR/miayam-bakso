import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MotionConfig } from 'motion/react'
import { BrowserRouter } from 'react-router'
import { App } from '@/app/App'
import '@/app/styles.css'

if(location.pathname==='/' && new URLSearchParams(location.search).has('code')){
  history.replaceState(null,'','/admin/pulihkan'+location.search)
}

const root = document.getElementById('root')
if (!root) throw new Error('Wadah aplikasi tidak ditemukan.')

createRoot(root).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </MotionConfig>
  </StrictMode>,
)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.register('/sw.js').catch(()=>{/* Aplikasi tetap tersedia di browser. */})
}
