import { getProvider, isLoopbackUrl } from '@/components/cascade/providers'
import type { ChatMessageInput } from '@/components/cascade/providers'

export function sameConnectionEndpoint(left: string, right: string) {
  return left.trim().replace(/\/+$/, '') === right.trim().replace(/\/+$/, '')
}

export function chatCompletionsUrl(baseUrl: string) {
  const clean = baseUrl.trim().replace(/\/+$/, '')
  return clean.endsWith('/chat/completions') ? clean : `${clean}/chat/completions`
}

export function providerErrorForStatus(status: number) {
  if (status === 401 || status === 403) return 'unauthorized'
  if (status === 404) return 'not_found'
  if (status === 429) return 'rate_limit'
  return 'unavailable'
}

export function extractChatContent(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object' || !('choices' in payload)) return null
  const choices = payload.choices
  if (!Array.isArray(choices)) return null
  const first = choices[0]
  if (!first || typeof first !== 'object' || !('message' in first)) return null
  const message = first.message
  if (!message || typeof message !== 'object' || !('content' in message)) return null
  const content = message.content
  if (typeof content === 'string') return content.trim() || null
  if (!Array.isArray(content)) return null
  const text = content.map((part) => {
    if (typeof part === 'string') return part
    if (part && typeof part === 'object' && 'text' in part && typeof part.text === 'string') return part.text
    return ''
  }).join('')
  return text.trim() || null
}

export function validConnectionEndpoint(providerId: string, baseUrl: string) {
  const provider = getProvider(providerId)
  if (provider.kind === 'browser') return true
  try {
    const url = new URL(baseUrl)
    if (url.username || url.password || url.search || url.hash) return false
    if (provider.kind === 'local' || (provider.kind === 'custom' && isLoopbackUrl(baseUrl))) return url.protocol === 'http:' || url.protocol === 'https:'
    if (url.protocol !== 'https:') return false
    if (provider.kind === 'cloud') return url.origin === new URL(provider.baseUrl).origin && url.pathname.replace(/\/+$/, '') === new URL(provider.baseUrl).pathname
    const host = url.hostname.toLowerCase()
    if (!host.includes('.') || host.endsWith('.local') || host.endsWith('.internal') || host.includes(':')) return false
    if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) {
      const [a = 0, b = 0] = host.split('.').map(Number)
      if (a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31) || (a === 100 && b >= 64 && b <= 127) || (a === 198 && (b === 18 || b === 19))) return false
    }
    return true
  } catch { return false }
}

export function remoteChatRequest(input: { provider: string; baseUrl: string; apiKey: string; model: string; messages: ChatMessageInput[] }) {
  const anthropic = input.provider === 'anthropic'
  const url = anthropic ? `${input.baseUrl.trim().replace(/\/+$/, '')}/messages` : chatCompletionsUrl(input.baseUrl)
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (anthropic) {
    headers['x-api-key'] = input.apiKey
    headers['anthropic-version'] = '2023-06-01'
  } else if (input.apiKey) headers['Authorization'] = `Bearer ${input.apiKey}`
  const system = input.messages.filter(message => message.role === 'system').map(message => message.content).join('\n\n')
  const body = anthropic ? {
    model: input.model, max_tokens: 2048,
    messages: input.messages.filter(message => message.role !== 'system'),
    ...(system ? { system } : {}),
  } : { model: input.model, messages: input.messages, stream: false }
  return { url, headers, body }
}

export function extractProviderContent(provider: string, payload: unknown): string | null {
  if (provider !== 'anthropic') return extractChatContent(payload)
  if (!payload || typeof payload !== 'object' || !('content' in payload) || !Array.isArray(payload.content)) return null
  const text = payload.content.map((block: unknown) => {
    if (block && typeof block === 'object' && 'type' in block && block.type === 'text' && 'text' in block && typeof block.text === 'string') return block.text
    return ''
  }).join('').trim()
  return text || null
}
