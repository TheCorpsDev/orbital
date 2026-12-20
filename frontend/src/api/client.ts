import axios, { AxiosError } from 'axios'
import i18n from '@/i18n'
import { useAuth } from '@/stores/auth'
import type { ApiEnvelope, ApiValidationError } from '@/types/api'

/** Client HTTP dell'API Orbital: token Bearer, lingua e uscita automatica sul 401. */
export const api = axios.create({
  baseURL: '/api/v1',
  headers: { Accept: 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = useAuth.getState().token
  if (token) config.headers.Authorization = `Bearer ${token}`
  config.headers['Accept-Language'] = i18n.language
  return config
})

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401 && useAuth.getState().token) {
      useAuth.getState().setToken(null)
    }
    return Promise.reject(error)
  },
)

/** Estrae `data` dalla busta standard. */
export async function unwrap<T>(request: Promise<{ data: ApiEnvelope<T> }>): Promise<T> {
  const response = await request
  return response.data.data
}

/** Messaggio leggibile di un errore API (primo errore di validazione o messaggio generale). */
export function errorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<ApiValidationError>(error)) {
    const body = error.response?.data
    const first = body?.errors ? Object.values(body.errors)[0]?.[0] : undefined
    return first ?? body?.message ?? fallback
  }
  return fallback
}
