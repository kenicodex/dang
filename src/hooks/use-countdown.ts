import { useEffect, useState } from 'react'

export function useCountdown(targetDate: Date) {
  const [remainingMs, setRemainingMs] = useState(
    () => targetDate.getTime() - Date.now(),
  )

  useEffect(() => {
    // Already over: nothing to tick, so no re-renders.
    if (targetDate.getTime() - Date.now() <= 0) return
    const timer = setInterval(() => {
      const ms = targetDate.getTime() - Date.now()
      setRemainingMs(ms)
      // Stop ticking once the target has passed.
      if (ms <= 0) clearInterval(timer)
    }, 1000)
    return () => clearInterval(timer)
  }, [targetDate])

  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000))

  return {
    hours: Math.floor(totalSeconds / 3600),
    minutes: Math.floor((totalSeconds % 3600) / 60),
    seconds: totalSeconds % 60,
    isDone: remainingMs <= 0,
  }
}
