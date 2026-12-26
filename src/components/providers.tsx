'use client'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { ApiError } from '@/lib/api'
import { steadyDom } from '@/lib/steady-dom'

if (typeof window !== 'undefined') steadyDom(Node.prototype)

interface Toast { id: number; text: string; bad: boolean }
const ToastContext = createContext<(text: string, bad?: boolean) => void>(() => {})
export const useToast = () => useContext(ToastContext)

export function Providers({ children }: { children: ReactNode }) {
  const [queries] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 10_000,
        retry: (count, error) => count < 2 && error instanceof ApiError && (error.status === 0 || error.status >= 500),
      },
    },
  }))
  const [toasts, setToasts] = useState<Toast[]>([])
  const show = useCallback((text: string, bad = false) => {
    if (!text) return
    const id = Date.now() + Math.random()
    setToasts((all) => [...all.slice(-2), { id, text, bad }])
    setTimeout(() => setToasts((all) => all.filter((t) => t.id !== id)), bad ? 7000 : 4000)
  }, [])

  return (
    <QueryClientProvider client={queries}>
      <ToastContext value={show}>
        {children}
        {/* A popover sits above open dialogs, where a plain fixed box would hide. Older phones do not know it and show the box */}
        <div role="status" aria-live="polite" ref={(box) => { if (box && toasts.length) { box.hidePopover?.(); box.showPopover?.() } }} popover="manual"
          className="pointer-events-none fixed inset-x-4 top-auto bottom-20 m-0 mx-auto w-auto max-w-sm space-y-2 bg-transparent p-0 lg:bottom-6">
          {toasts.map((toast) => (
            <p key={toast.id} className="flex animate-rise items-start gap-2.5 rounded-xl bg-zinc-900 px-4 py-3 text-sm text-white shadow-xl dark:bg-zinc-100 dark:text-zinc-900">
              {toast.bad ? <CircleAlert className="mt-0.5 size-4 shrink-0 text-rose-400 dark:text-rose-600" /> : <CircleCheck className="mt-0.5 size-4 shrink-0 text-emerald-400 dark:text-emerald-600" />}
              {toast.text}
            </p>
          ))}
        </div>
      </ToastContext>
    </QueryClientProvider>
  )
}
