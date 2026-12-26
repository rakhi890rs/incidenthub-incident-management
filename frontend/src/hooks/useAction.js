import { useState } from 'react'
import { useToast } from './useToast.js'

// Runs a change such as "assign", shows the result as a toast, and reports
// whether it is still running so the button can be disabled.
export function useAction() {
  const [busy, setBusy] = useState(false)
  const toast = useToast()

  async function run(action, onSuccess) {
    setBusy(true)
    try {
      const { message, data } = await action()
      toast(message)
      onSuccess?.(data)
    } catch (error) {
      toast(error.message, 'error')
    } finally {
      setBusy(false)
    }
  }

  return [run, busy]
}
