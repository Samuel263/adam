import type { ChatMessageInput } from '@/components/cascade/providers'
import { extractProviderContent, remoteChatRequest, validConnectionEndpoint, providerErrorForStatus } from './model-provider-core'

type EncryptedValue = { cipher: string; iv: string }

function toBase64(bytes: Uint8Array) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function fromBase64(value: string) {
  const binary = atob(value)
  return Uint8Array.from(binary, (char) => char.charCodeAt(0))
}

async function encryptionKey() {
  const secret = process.env['MODEL_PROVIDER_ENCRYPTION_KEY']
  if (!secret) throw new Error('Model provider encryption is not configured')
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt'])
}

export async function encryptApiKey(value: string): Promise<EncryptedValue> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    await encryptionKey(),
    new TextEncoder().encode(value),
  )
  return { cipher: toBase64(new Uint8Array(encrypted)), iv: toBase64(iv) }
}

export async function decryptApiKey(cipher: string, iv: string) {
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: fromBase64(iv) },
    await encryptionKey(),
    fromBase64(cipher),
  )
  return new TextDecoder().decode(decrypted)
}

export async function requestRemoteChat(input: {
  provider: string
  baseUrl: string
  apiKey: string
  model: string
  messages: ChatMessageInput[]
}): Promise<{ content: string | null; error: string | null }> {
  try {
    if (!validConnectionEndpoint(input.provider, input.baseUrl) || new URL(input.baseUrl).protocol !== 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(new URL(input.baseUrl).hostname)) return { content: null, error: 'invalid_url' }
    const { url, headers, body } = remoteChatRequest(input)
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      redirect: 'manual',
      signal: AbortSignal.timeout(60_000),
    })
    if (response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400)) return { content: null, error: 'invalid_url' }
    if (!response.ok) return { content: null, error: providerErrorForStatus(response.status) }
    const payload: unknown = await response.json()
    if (payload && typeof payload === 'object' && 'error' in payload && payload.error && typeof payload.error === 'object') {
      const code = 'code' in payload.error && typeof payload.error.code === 'number' ? payload.error.code : 500
      return { content: null, error: providerErrorForStatus(code) }
    }
    const content = extractProviderContent(input.provider, payload)
    return content ? { content, error: null } : { content: null, error: 'empty' }
  } catch {
    return { content: null, error: 'unavailable' }
  }
}
