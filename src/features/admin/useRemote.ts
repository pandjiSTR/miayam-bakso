import { useEffect, useEffectEvent, useState } from 'react'
import { message } from './client'

export function useRemote<T>(load:(signal:AbortSignal)=>Promise<T>,version:number|string=0) {
  const [data,setData]=useState<T>()
  const [error,setError]=useState('')
  const [retry,setRetry]=useState(0)
  const request=useEffectEvent(load)
  useEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    request(signal).then(result=>{
      if (!signal.aborted) {setData(result);setError('')}
    }).catch(e=>{if (!signal.aborted) setError(message(e))})
    return ()=>controller.abort()
  },[version,retry])
  return {data,error,refresh:()=>setRetry(n=>n+1),setData}
}
