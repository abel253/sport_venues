export type SmasherType = 'success' | 'error' | 'info'

export interface SmasherMessage {
  id: string
  message: string
  type: SmasherType
  duration: number
}

export const useSmasher = () => {
  const messages = useState<SmasherMessage[]>('smasher-messages', () => [])

  const dismiss = (id: string) => {
    messages.value = messages.value.filter((item) => item.id !== id)
  }

  const show = (
    message: string,
    type: SmasherType = 'info',
    duration = 4000
  ) => {
    if (!message.trim()) return

    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    messages.value = [...messages.value, { id, message, type, duration }]

    if (import.meta.client && duration > 0) {
      setTimeout(() => dismiss(id), duration)
    }

    return id
  }

  const success = (message: string, duration = 4000) =>
    show(message, 'success', duration)

  const error = (message: string, duration = 5000) =>
    show(message, 'error', duration)

  const info = (message: string, duration = 4000) =>
    show(message, 'info', duration)

  const clear = () => {
    messages.value = []
  }

  return {
    messages: readonly(messages),
    show,
    success,
    error,
    info,
    dismiss,
    clear,
  }
}