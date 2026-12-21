import { CircleCheck } from 'lucide-react'
import { useLocation } from 'react-router'
import { create } from 'zustand'

const useNotice=create(()=>({message:'',path:''}))
let timer:number

export function notify(message:string) {
  window.clearTimeout(timer)
  useNotice.setState({message,path:window.location.pathname})
  timer=window.setTimeout(()=>useNotice.setState({message:''}),2600)
}

export function Feedback() {
  const {pathname}=useLocation()
  const message=useNotice(s=>s.path===pathname?s.message:'')
  return <div role="status" className="feedback">{message && <span><CircleCheck size={19}/>{message}</span>}</div>
}
