function words(input:string) {
  return input.toLowerCase().replace(/\bmie\b/g,'mi').split(/[^a-z0-9]+/).filter(Boolean)
}

// Satu huruf tertukar, salah, kurang atau berlebih pada kata yang cukup panjang.
function closeWord(a:string,b:string) {
  if(a==='mi') return b===a
  if(b.includes(a)) return true
  if(a.length<4 || Math.abs(a.length-b.length)>1) return false
  let i=0
  while(i<a.length && a[i]===b[i]) i++
  if(a.length!==b.length) return a.slice(i+Number(a.length>b.length))===b.slice(i+Number(b.length>a.length))
  return a.slice(i+1)===b.slice(i+1) ||
    (a[i]===b[i+1] && a[i+1]===b[i] && a.slice(i+2)===b.slice(i+2))
}

export function matchesMenu(name:string,query:string) {
  const parts=words(name)
  return words(query).every(word=>parts.some(part=>closeWord(word,part)))
}
