import { useEffect, useRef, useState } from 'react'
import { MicrophoneIcon } from '@phosphor-icons/react'

type Recognition = {
  start(): void
  abort(): void
  onresult: (e: { results: { transcript: string }[][] }) => void
  onerror: () => void
  onend: () => void
}
type Engine = new () => Recognition

export function Dictation({ append }: { append: (text: string) => void }) {
  const browser = window as Window & { SpeechRecognition?: Engine; webkitSpeechRecognition?: Engine }
  const Engine = browser.SpeechRecognition ?? browser.webkitSpeechRecognition
  const active = useRef<Recognition | null>(null)
  const [listening, setListening] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(
    () => () => {
      active.current?.abort()
      active.current = null
    },
    [],
  )
  if (!Engine) return <span className="text-xs text-muted">Voice unavailable in this browser</span>
  function dictate() {
    if (active.current) {
      active.current.abort()
      return
    }
    if (!Engine) return
    const mic = new Engine()
    active.current = mic
    setFailed(false)
    mic.onresult = (e) => {
      if (active.current === mic) append(e.results[0][0].transcript)
    }
    mic.onerror = () => setFailed(true)
    mic.onend = () => {
      active.current = null
      setListening(false)
    }
    try {
      mic.start()
      setListening(true)
    } catch {
      mic.onend()
      setFailed(true)
    }
  }
  return (
    <div className="text-xs text-muted">
      <button type="button" onClick={dictate} className="inline-flex items-center gap-1 font-semibold text-accent-ink">
        <MicrophoneIcon size={16} />
        {listening ? 'Stop' : 'Dictate'}
      </button>
      {failed ? ' Voice unavailable. Type instead.' : ' Your browser may process audio online.'}
    </div>
  )
}
