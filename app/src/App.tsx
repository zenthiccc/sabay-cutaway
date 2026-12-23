import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/auth-context'
import { AppShell } from './components/AppShell'
import { FullScreen } from './components/FullScreen'
import { ViewProvider } from './components/ViewProvider'
import { CalendarPage } from './features/calendar/CalendarPage'
import { CountdownsPage } from './features/countdowns/CountdownsPage'
import { HomePage } from './features/home/HomePage'
import { SchedulePage } from './features/schedule/SchedulePage'
import { TodosPage } from './features/todos/TodosPage'
import { supabase } from './lib/supabase'
import { Login } from './routes/Login'

const button =
  'mt-5 w-full rounded-lg bg-accent-strong px-4 py-2.5 text-sm font-medium text-white hover:opacity-90'

export default function App() {
  const auth = useAuth()

  if (auth.status === 'loading') {
    return (
      <div className="grid min-h-dvh place-items-center text-sm text-slate-500" role="status">
        Loading…
      </div>
    )
  }

  if (auth.status === 'signedOut') return <Login />

  if (auth.status === 'error') {
    return (
      <FullScreen title="Can't reach the tracker">
        <p className="mt-2 text-sm text-slate-600">
          You are signed in, but your data could not be loaded. Check your connection.
        </p>
        <button type="button" onClick={auth.retry} className={button}>
          Try again
        </button>
      </FullScreen>
    )
  }

  if (auth.status === 'notMember') {
    return (
      <FullScreen title="Not on the members list">
        <p className="mt-2 text-sm text-slate-600">
          <span className="font-medium text-slate-900">{auth.email}</span> is signed in but has
          not been added to this tracker yet.
        </p>
        <button type="button" onClick={() => void supabase.auth.signOut()} className={button}>
          Sign out
        </button>
      </FullScreen>
    )
  }

  return (
    <ViewProvider>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<HomePage />} />
          <Route path="todos" element={<TodosPage />} />
          <Route path="countdowns" element={<CountdownsPage />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="schedule" element={<SchedulePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </ViewProvider>
  )
}
