import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import './i18n'
import './index.css'
import './stores/theme'
import App from './App'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, refetchOnWindowFocus: true, retry: 1 },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
        <Toaster position="bottom-center" toastOptions={{ unstyled: true, classNames: { toast: 'toast-glass', title: 'toast-title', description: 'toast-desc', actionButton: 'toast-action' } }} />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
