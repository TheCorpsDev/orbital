import { useCallback, useEffect, useRef, useState } from 'react'

/** Interfaccia minima della Web Speech API (non è nei tipi DOM di TypeScript). */
interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

type RecognitionCtor = new () => SpeechRecognitionLike

/** Costruttore del riconoscimento vocale del browser, se c'è (Chrome, Edge, Safari). */
function recognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export type DictationMode = 'speech' | 'record' | 'none'

/**
 * Problemi del microfono: permesso negato, nessun microfono, servizio di dettatura del browser non raggiungibile
 * (Brave, Opera e altri Chromium non hanno il servizio di Google) o errore sconosciuto.
 */
export type DictationError = 'denied' | 'no-mic' | 'service' | 'unknown' | null

/** Errori della Web Speech API dopo cui il riconoscimento del browser non è utilizzabile. */
const SERVICE_ERRORS = ['network', 'service-not-allowed', 'language-not-supported', 'bad-grammar']

/**
 * Dettatura: con il riconoscimento del browser il testo arriva mentre si parla e, se c'è la chiave Groq, intanto si
 * registra anche l'audio, che Whisper trascrive meglio (riconosce i nomi inglesi dei progetti). Dove il browser non
 * sa dettare si registra soltanto.
 * `start()` comincia da capo, `pause()` e `resume()` fermano e riprendono senza perdere il testo,
 * `stop()` chiude e restituisce il testo o l'audio.
 */
export function useDictation(language: string, canRecord: boolean) {
  const [Ctor] = useState(() => (typeof window !== 'undefined' ? recognitionCtor() : null))
  const [speechBroken, setSpeechBroken] = useState(false)
  const recordable = canRecord && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices
  const mode: DictationMode = Ctor && !speechBroken ? 'speech' : recordable ? 'record' : 'none'
  const [finalText, setFinalText] = useState('')
  const [interim, setInterim] = useState('')
  const [active, setActive] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [error, setError] = useState<DictationError>(null)
  const recognition = useRef<SpeechRecognitionLike | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const wanted = useRef(false)
  const finalRef = useRef('')
  const interimRef = useRef('')

  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => window.clearInterval(id)
  }, [active])

  /** Registra l'audio con MediaRecorder; in parallelo alla dettatura un errore non blocca nulla. */
  const startRecording = useCallback(async (parallel = false) => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // La finestra potrebbe essere stata chiusa mentre il browser chiedeva il permesso.
      if (!wanted.current) return stream.getTracks().forEach((track) => track.stop())
      const rec = new MediaRecorder(stream)
      chunks.current = []
      rec.ondataavailable = (e) => chunks.current.push(e.data)
      rec.start()
      recorder.current = rec
      setActive(true)
    } catch (e) {
      if (parallel) return
      const name = e instanceof DOMException ? e.name : ''
      setError(name === 'NotAllowedError' ? 'denied' : name === 'NotFoundError' ? 'no-mic' : 'unknown')
    }
  }, [])

  /** Avvia il riconoscimento del browser; il testo nuovo si aggiunge a quello già dettato. */
  const listen = useCallback(() => {
    if (!Ctor) return
    const r = new Ctor()
    r.lang = language === 'en' ? 'en-US' : 'it-IT'
    r.continuous = true
    r.interimResults = true
    r.onresult = (event) => {
      let live = ''
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) finalRef.current = `${finalRef.current} ${result[0].transcript}`.trim()
        else live += result[0].transcript
      }
      interimRef.current = live
      setFinalText(finalRef.current)
      setInterim(live)
    }
    r.onerror = (event) => {
      // Pause e interruzioni volute non sono errori: si riparte da onend.
      if (event.error === 'no-speech' || event.error === 'aborted') return
      wanted.current = false
      recognition.current = null
      setActive(false)

      if (event.error === 'not-allowed') return setError('denied')
      if (event.error === 'audio-capture') return setError('no-mic')
      if (SERVICE_ERRORS.includes(event.error)) {
        // Il browser ha la dettatura ma non il servizio: chi usa l'hook riparte in modalità registrazione.
        setSpeechBroken(true)
        if (!recordable) setError('service')
        return
      }
      setError('unknown')
    }
    // Il browser chiude la sessione dopo una pausa: si riparte finché l'utente non ferma.
    r.onend = () => {
      // Il testo "in corso" della sessione chiusa resta: diventa definitivo.
      if (interimRef.current) {
        finalRef.current = `${finalRef.current} ${interimRef.current}`.trim()
        interimRef.current = ''
        setFinalText(finalRef.current)
        setInterim('')
      }
      if (!wanted.current || recognition.current !== r) return
      try {
        r.start()
      } catch {
        setActive(false)
      }
    }
    recognition.current = r

    try {
      r.start()
      setActive(true)
    } catch {
      recognition.current = null
      wanted.current = false
      setError('unknown')
    }
  }, [Ctor, language, recordable])

  /** Comincia da capo. */
  const start = useCallback(async () => {
    setError(null)
    setSeconds(0)
    setInterim('')
    setFinalText('')
    finalRef.current = ''
    interimRef.current = ''
    wanted.current = true

    if (mode === 'record') return startRecording()
    if (mode === 'speech') {
      listen()
      if (recordable) void startRecording(true)
    }
  }, [listen, mode, recordable, startRecording])

  /** Mette in pausa senza perdere quello che è già stato detto. */
  const pause = useCallback(() => {
    wanted.current = false
    setActive(false)
    const r = recognition.current
    recognition.current = null
    r?.stop()
    if (recorder.current?.state === 'recording') recorder.current.pause()
  }, [])

  /** Riprende dopo una pausa (o dopo un errore temporaneo). */
  const resume = useCallback(() => {
    setError(null)
    wanted.current = true
    if (recorder.current?.state === 'paused') {
      recorder.current.resume()
      setActive(true)
    } else if (mode === 'record') {
      void startRecording()
    }
    if (mode === 'speech') listen()
  }, [listen, mode, startRecording])

  /** Ferma e restituisce il testo del browser e, se registrato, l'audio. */
  const stop = useCallback(async (): Promise<{ text: string; audio: Blob | null } | null> => {
    wanted.current = false
    setActive(false)

    const r = recognition.current
    if (r) {
      recognition.current = null
      r.stop()
    }
    const text = `${finalRef.current} ${interimRef.current}`.trim()

    const rec = recorder.current
    if (rec) {
      recorder.current = null
      const done = new Promise<Blob>((resolve) => {
        rec.onstop = () => resolve(new Blob(chunks.current, { type: rec.mimeType || 'audio/webm' }))
      })
      rec.stop()
      rec.stream.getTracks().forEach((track) => track.stop())
      const audio = await done
      if (audio.size > 0 || text) return { text, audio: audio.size > 0 ? audio : null }
      return null
    }

    return text ? { text, audio: null } : null
  }, [])

  /** Interrompe senza restituire nulla (chiusura della finestra). */
  const cancel = useCallback(() => {
    wanted.current = false
    const r = recognition.current
    recognition.current = null
    r?.abort()
    if (recorder.current) {
      recorder.current.stream.getTracks().forEach((track) => track.stop())
      recorder.current = null
    }
    setActive(false)
  }, [])

  return { mode, active, seconds, finalText, interim, error, start, pause, resume, stop, cancel }
}
