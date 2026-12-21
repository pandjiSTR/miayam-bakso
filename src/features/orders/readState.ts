import { useSyncExternalStore } from 'react'
import type { Order } from './localOrders'

const memory=new Map<string,number>()
let revision=0
const listeners=new Set<()=>void>()
function changed(){
  revision++
  for(const callback of listeners) callback()
}
function subscribe(callback:()=>void){
  listeners.add(callback)
  if(listeners.size===1) window.addEventListener('storage',changed)
  return ()=>{
    listeners.delete(callback)
    if(!listeners.size) window.removeEventListener('storage',changed)
  }
}
export function useReadRevision(){
  return useSyncExternalStore(subscribe,()=>revision)
}
export function readKey(order:Pick<Order,'order_no'|'created_at'>,role:'admin'|'guest'){
  return 'pak-dodo.read.'+role+'.'+order.order_no+'.'+order.created_at
}
export function readCount(key:string){
  try{return Number(localStorage.getItem(key))||0}
  catch{return memory.get(key)??0}
}
export function markRead(key:string,n:number){
  if(n<=readCount(key)) return
  try{localStorage.setItem(key,String(n))}catch{memory.set(key,n)}
  changed()
}
