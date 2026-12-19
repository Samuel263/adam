import { afterEach, describe, expect, it, vi } from 'vitest'
import { chatCompletionsUrl, extractChatContent, providerErrorForStatus, remoteChatRequest, extractProviderContent, validConnectionEndpoint } from '@/lib/model-provider-core'
import { runsInBrowser } from '@/components/cascade/providers'

describe('model provider endpoints', () => {
  it('adds the OpenAI chat completions path once', () => {
    expect(chatCompletionsUrl('https://openrouter.ai/api/v1/')).toBe('https://openrouter.ai/api/v1/chat/completions')
    expect(chatCompletionsUrl('https://api.example.com/v1/chat/completions')).toBe('https://api.example.com/v1/chat/completions')
  })

  it('maps provider failures to safe actionable errors', () => {
    expect(providerErrorForStatus(401)).toBe('unauthorized')
    expect(providerErrorForStatus(404)).toBe('not_found')
    expect(providerErrorForStatus(429)).toBe('rate_limit')
    expect(providerErrorForStatus(500)).toBe('unavailable')
  })
})

describe('model provider responses', () => {
  it('reads standard string responses', () => {
    expect(extractChatContent({ choices: [{ message: { content: '  Hola  ' } }] })).toBe('Hola')
  })

  it('reads multipart text responses', () => {
    expect(extractChatContent({ choices: [{ message: { content: [{ type: 'text', text: 'Hola ' }, { type: 'text', text: 'mundo' }] } }] })).toBe('Hola mundo')
  })

  it('rejects empty or malformed responses', () => {
    expect(extractChatContent({ choices: [] })).toBeNull()
    expect(extractChatContent({ choices: [{ message: { content: ' ' } }] })).toBeNull()
  })
})

describe('local model routing', () => {
  it('keeps local providers and loopback custom endpoints in the browser', () => {
    expect(runsInBrowser({ provider: 'ollama', baseUrl: 'http://localhost:11434/v1' })).toBe(true)
    expect(runsInBrowser({ provider: 'custom', baseUrl: 'http://127.0.0.1:9000/v1' })).toBe(true)
  })

  it('uses the protected backend for public remote providers', () => {
    expect(runsInBrowser({ provider: 'openai', baseUrl: 'https://api.openai.com/v1' })).toBe(false)
    expect(runsInBrowser({ provider: 'custom', baseUrl: 'https://models.example.com/v1' })).toBe(false)
  })
})


describe('provider-specific requests', () => {
  it('sends Anthropic a Messages request with system instructions outside the conversation', () => {
    const request = remoteChatRequest({ provider: 'anthropic', baseUrl: 'https://api.anthropic.com/v1', apiKey: '', model: 'claude-example', messages: [{ role: 'system', content: 'Be concise.' }, { role: 'user', content: 'Hello' }] })
    expect(request.url).toBe('https://api.anthropic.com/v1/messages')
    expect(request.headers['anthropic-version']).toBe('2023-06-01')
    expect(request.body).toEqual({ model: 'claude-example', max_tokens: 2048, system: 'Be concise.', messages: [{ role: 'user', content: 'Hello' }] })
    expect(extractProviderContent('anthropic', { content: [{ type: 'thinking', thinking: 'internal' }, { type: 'text', text: 'Hello' }] })).toBe('Hello')
  })
  it('keeps compatible providers on the Chat Completions format', () => {
    const request = remoteChatRequest({ provider: 'gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', apiKey: '', model: 'gemini-example', messages: [{ role: 'user', content: 'Hello' }] })
    expect(request.url).toBe('https://generativelanguage.googleapis.com/v1beta/openai/chat/completions')
    expect(request.body).toEqual({ model: 'gemini-example', stream: false, messages: [{ role: 'user', content: 'Hello' }] })
  })
  it('rejects changed preset destinations and private remote endpoints', () => {
    expect(validConnectionEndpoint('openai', 'https://example.com/v1')).toBe(false)
    expect(validConnectionEndpoint('openai', 'http://localhost:1234/v1')).toBe(false)
    expect(validConnectionEndpoint('openai', 'https://api.openai.com/v1')).toBe(true)
    expect(validConnectionEndpoint('custom', 'https://169.254.169.254/v1')).toBe(false)
    expect(validConnectionEndpoint('custom', 'https://[::1]/v1')).toBe(true)
    expect(validConnectionEndpoint('custom', 'https://models.example.com/v1')).toBe(true)
    expect(validConnectionEndpoint('custom', 'https://models.example.com/v1?key=private')).toBe(false)
    expect(validConnectionEndpoint('ollama', 'http://localhost:11434/v1')).toBe(true)
    expect(validConnectionEndpoint('transformers', '')).toBe(true)
  })
})

afterEach(() => vi.unstubAllGlobals())
describe('remote chat execution', () => {
  it('parses native Anthropic responses and refuses redirecting credentials', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ content: [{ type: 'text', text: 'Remote answer' }] })))
    vi.stubGlobal('fetch', fetch)
    const { requestRemoteChat } = await import('@/lib/model-providers.server')
    expect(await requestRemoteChat({ provider: 'anthropic', baseUrl: 'https://api.anthropic.com/v1', apiKey: '', model: 'claude-example', messages: [{ role: 'user', content: 'Hello' }] })).toEqual({ content: 'Remote answer', error: null })
    expect(fetch.mock.calls[0]?.[0]).toBe('https://api.anthropic.com/v1/messages')
    expect(fetch.mock.calls[0]?.[1]?.redirect).toBe('manual')
  })
  it('rejects redirect responses without following credentials', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { location: 'https://other.example.com/chat' } })))
    const { requestRemoteChat } = await import('@/lib/model-providers.server')
    expect(await requestRemoteChat({ provider: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', apiKey: 'test-key', model: 'openai/gpt-4o-mini', messages: [{ role: 'user', content: 'Hello' }] })).toEqual({ content: null, error: 'invalid_url' })
  })
  it('surfaces upstream OpenRouter errors returned with HTTP 200', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: { code: 429, message: 'Rate limited' } }), { status: 200 })))
    const { requestRemoteChat } = await import('@/lib/model-providers.server')
    expect(await requestRemoteChat({ provider: 'openrouter', baseUrl: 'https://openrouter.ai/api/v1', apiKey: 'test-key', model: 'openai/gpt-4o-mini', messages: [{ role: 'user', content: 'Hello' }] })).toEqual({ content: null, error: 'rate_limit' })
  })
  it('reports remote rate limits without replacing them with a demo answer', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 429 })))
    const { requestRemoteChat } = await import('@/lib/model-providers.server')
    expect(await requestRemoteChat({ provider: 'openai', baseUrl: 'https://api.openai.com/v1', apiKey: '', model: 'example', messages: [{ role: 'user', content: 'Hello' }] })).toEqual({ content: null, error: 'rate_limit' })
  })
})


it('treats trailing slashes as the same endpoint but never a changed host or path', async () => {
  const { sameConnectionEndpoint } = await import('@/lib/model-provider-core')
  expect(sameConnectionEndpoint('https://api.openai.com/v1', ' https://api.openai.com/v1/ ')).toBe(true)
  expect(sameConnectionEndpoint('https://api.openai.com/v1', 'https://example.com/v1')).toBe(false)
  expect(sameConnectionEndpoint('https://api.openai.com/v1', 'https://api.openai.com/v2')).toBe(false)
})
