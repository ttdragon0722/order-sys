import { useState, useCallback } from 'react'

interface ToastMessage {
  id: string
  title: string
  variant?: 'default' | 'destructive' | 'success'
}

let toastCallbacks: ((msg: Omit<ToastMessage, 'id'>) => void)[] = []

export function toast(msg: Omit<ToastMessage, 'id'>): void {
  toastCallbacks.forEach((cb) => cb(msg))
}

export function useToastManager(): {
  toasts: ToastMessage[]
  dismiss: (id: string) => void
  subscribe: (cb: (msg: Omit<ToastMessage, 'id'>) => void) => () => void
} {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const subscribe = useCallback((cb: (msg: Omit<ToastMessage, 'id'>) => void) => {
    const handler = (msg: Omit<ToastMessage, 'id'>) => {
      const id = `${Date.now()}-${Math.random()}`
      setToasts((prev) => [...prev, { ...msg, id }])
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id))
      }, 3000)
      cb(msg)
    }
    toastCallbacks.push(handler)
    return () => {
      toastCallbacks = toastCallbacks.filter((c) => c !== handler)
    }
  }, [])

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  return { toasts, dismiss, subscribe }
}
