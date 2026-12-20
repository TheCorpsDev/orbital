import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, unwrap } from './client'
import { useAuth } from '@/stores/auth'
import type { AuthToken, CurrentUser, Session } from '@/types/api'

export const meKey = ['me'] as const

/** Utente corrente e stato del primo avvio; attiva solo con un token. */
export function useMe() {
  const token = useAuth((s) => s.token)
  return useQuery({
    queryKey: meKey,
    queryFn: () => unwrap<CurrentUser>(api.get('/me')),
    enabled: token !== null,
    staleTime: 60_000,
  })
}

/** URL di autorizzazione GitHub verso cui mandare il browser. */
export function fetchGitHubLoginUrl() {
  return unwrap<{ url: string }>(api.get('/auth/github/redirect'))
}

/** Scambia il codice monouso del callback con il token. */
export function useExchangeCode() {
  const setToken = useAuth((s) => s.setToken)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (code: string) => unwrap<AuthToken>(api.post('/auth/github/exchange', { code })),
    onSuccess: (data) => {
      if (data.token) {
        setToken(data.token)
        void qc.invalidateQueries({ queryKey: meKey })
      }
    },
  })
}

/** Accesso di riserva con email e password. */
export function useLogin() {
  const setToken = useAuth((s) => s.setToken)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { email: string; password: string; remember: boolean }) =>
      unwrap<AuthToken>(api.post('/auth/login', { email: input.email, password: input.password })),
    onSuccess: (data, input) => {
      if (data.token) {
        setToken(data.token, input.remember)
        void qc.invalidateQueries({ queryKey: meKey })
      }
    },
  })
}

/** Esce revocando il token e svuotando la cache. */
export function useLogout() {
  const setToken = useAuth((s) => s.setToken)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSettled: () => {
      setToken(null)
      qc.clear()
    },
  })
}

/** Esce da tutti i dispositivi revocando ogni token. */
export function useLogoutEverywhere() {
  const setToken = useAuth((s) => s.setToken)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post('/auth/logout-everywhere'),
    onSuccess: () => {
      setToken(null)
      qc.clear()
    },
  })
}

/** Chiude il primo avvio. */
export function useCompleteOnboarding() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.post('/onboarding/complete'),
    onSuccess: () => qc.invalidateQueries({ queryKey: meKey }),
  })
}

/** Secondo passo dell'accesso con il codice dell'app di autenticazione. */
export function useTwoFactorChallenge() {
  const setToken = useAuth((s) => s.setToken)
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (input: { challenge: string; code: string; remember?: boolean }) =>
      unwrap<AuthToken>(api.post('/auth/two-factor/challenge', { challenge: input.challenge, code: input.code })),
    onSuccess: (data, input) => {
      if (data.token) {
        setToken(data.token, input.remember ?? true)
        void qc.invalidateQueries({ queryKey: meKey })
      }
    },
  })
}

/** Prepara la 2FA: segreto e URL del QR. */
export function useSetupTwoFactor() {
  return useMutation({
    mutationFn: () => unwrap<{ secret: string; otpauth_url: string }>(api.post('/auth/two-factor/setup')),
  })
}

/** Conferma o disattiva la 2FA con un codice. */
export function useTwoFactorCode(action: 'confirm' | 'disable') {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (code: string) => api.post(`/auth/two-factor/${action}`, { code }),
    onSuccess: () => qc.invalidateQueries({ queryKey: meKey }),
  })
}

/** Sessioni attive. */
export function useSessions() {
  return useQuery({ queryKey: ['sessions'], queryFn: () => unwrap<Session[]>(api.get('/auth/sessions')) })
}

/** Chiude la sessione di un altro dispositivo. */
export function useRevokeSession() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api.delete(`/auth/sessions/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['sessions'] }),
  })
}
