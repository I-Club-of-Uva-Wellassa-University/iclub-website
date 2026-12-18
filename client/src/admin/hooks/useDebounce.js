import { useEffect, useState } from 'react'

/**
 * Delays updating the returned value until `delay` ms have elapsed
 * without `value` changing. Useful for search inputs so each keystroke
 * does not trigger a data query.
 */
export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value)

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value)
    }, delay)

    return () => clearTimeout(timer)
  }, [value, delay])

  return debouncedValue
}
