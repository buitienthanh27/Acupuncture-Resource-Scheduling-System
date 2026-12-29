import { request } from '../utils/http'
import type { Session } from '../types/session.type'

export function write<T>(path: string, body: object, user?: Session, method = 'POST') {
  return request<T>(path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(user ? { 'X-CSRF-Token': user.csrfToken } : {}) },
    body: JSON.stringify(body)
  })
}
