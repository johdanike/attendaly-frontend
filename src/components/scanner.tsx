'use client'

import jsQR from 'jsqr'
import { CameraOff } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { pathFromCode } from '@/lib/check-in'

/** The camera, looking for one of our codes. `onCode` gets the path inside it and says whether that ends the search. */
export function Scanner({ onCode }: { onCode: (path: string) => boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const found = useRef(onCode)
  useEffect(() => { found.current = onCode })
  const [blocked, setBlocked] = useState(false)
  const [wrong, setWrong] = useState(false)

  useEffect(() => {
    let stream: MediaStream | undefined
    let timer: ReturnType<typeof setTimeout> | undefined
    let stopped = false
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })

    function look() {
      const v = video.current
      if (stopped || !v || !context) return
      if (v.videoWidth) {
        const scale = Math.min(1, 720 / Math.max(v.videoWidth, v.videoHeight))
        canvas.width = Math.round(v.videoWidth * scale)
        canvas.height = Math.round(v.videoHeight * scale)
        context.drawImage(v, 0, 0, canvas.width, canvas.height)
        const code = jsQR(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height, { inversionAttempts: 'dontInvert' })
        if (code?.data) {
          const path = pathFromCode(code.data, location.origin)
          if (path && found.current(path)) { stopped = true; navigator.vibrate?.(60); return }
          setWrong(true)
        }
      }
      timer = setTimeout(look, 150)
    }

    async function start() {
      try {
        const camera = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } } })
        if (stopped) return camera.getTracks().forEach((track) => track.stop())
        stream = camera
        video.current!.srcObject = camera
        await video.current!.play()
        look()
      } catch {
        if (!stopped) setBlocked(true)
      }
    }
    void start()
    return () => { stopped = true; clearTimeout(timer); stream?.getTracks().forEach((track) => track.stop()) }
  }, [])

  if (blocked) {
    return <p className="flex gap-3 rounded-xl bg-zinc-100 p-4 text-sm leading-relaxed dark:bg-zinc-800"><CameraOff className="mt-0.5 size-5 shrink-0 text-zinc-500" />The camera is not available here. Allow it for this site in your browser, or scan with your phone&apos;s own camera app.</p>
  }
  return (
    <div>
      <div className="relative mx-auto aspect-square w-full max-w-md overflow-hidden rounded-3xl bg-brand-950">
        <video ref={video} playsInline muted className="size-full object-cover" /><div className="pointer-events-none absolute inset-[14%] rounded-3xl border-4 border-white/85" />
      </div>
      {wrong && <p role="status" className="mt-3 text-center text-sm font-medium text-rose-600 dark:text-rose-400">That code is for something else. Point at the one on the screen.</p>}
    </div>
  )
}
