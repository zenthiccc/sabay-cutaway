import { useEffect, useState } from 'react'
import { toISODate } from './dates'

export interface Now {
  /** Today's calendar date on this device. */
  today: string
  /** 0 = Sunday. */
  weekday: number
  /** Minutes since midnight. */
  minutes: number
}

function read(): Now {
  const date = new Date()
  return {
    today: toISODate(date),
    weekday: date.getDay(),
    minutes: date.getHours() * 60 + date.getMinutes(),
  }
}

/** The current date and time of day, refreshed every minute and when the page is shown again. */
export function useNow(): Now {
  const [now, setNow] = useState(read)

  useEffect(() => {
    const refresh = () => setNow(read())
    const timer = window.setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])

  return now
}
