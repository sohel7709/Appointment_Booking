import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import App from './App'
import { Providers } from './app/providers'
import './styles/globals.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      staleTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <Providers>
        <App />
        <Toaster
          position="top-right"
          richColors
          expand
          closeButton
          toastOptions={{
            style: {
              borderRadius: '14px',
              border: '1px solid hsl(var(--border) / 0.6)',
              fontSize: '13px',
            },
          }}
        />
      </Providers>
    </QueryClientProvider>
  </React.StrictMode>
)