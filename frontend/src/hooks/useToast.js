import { useContext } from 'react'
import { ToastContext } from '../context/contexts.js'

// const toast = useToast(); toast('Saved'); toast('Failed', 'error')
export const useToast = () => useContext(ToastContext)
