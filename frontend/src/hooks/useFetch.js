import { useCallback, useEffect, useRef, useState } from 'react'

// Loads data for a page and tracks its loading and error states.
//   load: function that calls the API
//   key:  changes when different data is needed (such as a new id or filter)
export function useFetch(load, key, { keepPrevious = false } = {}) {
  const [result, setResult] = useState({ key: null, data: null, error: null })
  const [version, setVersion] = useState(0)

  const latestLoad = useRef(load)
  useEffect(() => {
    latestLoad.current = load
  })

  useEffect(() => {
    // If the key changes before a reply arrives, that old reply is ignored.
    let current = true
    latestLoad
      .current()
      .then(({ data }) => current && setResult({ key, data, error: null }))
      .catch((error) => current && setResult({ key, data: null, error }))
    return () => {
      current = false
    }
  }, [key, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  const isCurrent = result.key === key

  return {
    data: isCurrent || keepPrevious ? result.data : null,
    error: isCurrent ? result.error : null,
    loading: !isCurrent,
    reload,
  }
}
