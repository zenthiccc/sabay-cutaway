import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/mona-sans/wdth.css'
import '@fontsource-variable/jetbrains-mono'
import { Server } from '../backend/server'
import type { Phone } from '../phone/bridge'
import { Page } from './Page'
import { useStore } from './store'
import './styles.css'

const server = Server.start()
server.then(
  (ready) => useStore.setState({ server: ready }),
  (error: Error) => useStore.setState({ failed: error.message }),
)
window.sabay = {
  server,
  register: (phone: Phone) => useStore.setState((s) => ({ phones: { ...s.phones, [phone.person]: phone } })),
}

createRoot(document.getElementById('root')!).render(<StrictMode><Page /></StrictMode>)
