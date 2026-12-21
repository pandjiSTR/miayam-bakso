export function chime(audio:AudioContext,kind=0) {
  for(const [i,hz] of [659,880].entries()){
    const at=audio.currentTime+i*.135
    const tone=audio.createOscillator()
    const gain=audio.createGain()
    tone.frequency.value=hz*([1,1.24,.8,.65][kind]??1)
    gain.gain.setValueAtTime(0,at)
    gain.gain.linearRampToValueAtTime(.12,at+.01)
    gain.gain.exponentialRampToValueAtTime(.001,at+.28)
    tone.connect(gain).connect(audio.destination)
    tone.start(at)
    tone.stop(at+.3)
  }
}
