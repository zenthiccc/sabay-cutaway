import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './auth/AuthProvider'
import { FullScreen } from './components/FullScreen'
import { ToastProvider } from './components/ToastProvider'
import { isConfigured } from './lib/supabase'
import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/figtree'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isConfigured ? (
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <App />
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </QueryClientProvider>
    ) : (
      <FullScreen title="Setup needed">
        <p className="mt-2 text-sm text-slate-600">
          Copy <code>.env.example</code> to <code>.env.local</code>, fill in the Supabase project
          URL and key, then restart the dev server. See the README for the steps.
        </p>
      </FullScreen>
    )}
  </StrictMode>,
)
