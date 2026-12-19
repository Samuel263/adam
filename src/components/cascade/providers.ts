export const PROVIDERS = [
  { id: 'openai', name: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini', kind: 'cloud', requiresKey: true },
  { id: 'openrouter', name: 'OpenRouter', baseUrl: 'https://openrouter.ai/api/v1', model: 'openai/gpt-4o-mini', kind: 'cloud', requiresKey: true },
  { id: 'gemini', name: 'Google Gemini', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', model: 'gemini-2.0-flash', kind: 'cloud', requiresKey: true },
  { id: 'grok', name: 'Grok (xAI)', baseUrl: 'https://api.x.ai/v1', model: 'grok-3-mini', kind: 'cloud', requiresKey: true },
  { id: 'anthropic', name: 'Anthropic', baseUrl: 'https://api.anthropic.com/v1', model: 'claude-3-5-haiku-latest', kind: 'cloud', requiresKey: true },
  { id: 'mistral', name: 'Mistral AI', baseUrl: 'https://api.mistral.ai/v1', model: 'mistral-small-latest', kind: 'cloud', requiresKey: true },
  { id: 'deepseek', name: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat', kind: 'cloud', requiresKey: true },
  { id: 'groq', name: 'Groq', baseUrl: 'https://api.groq.com/openai/v1', model: 'llama-3.1-8b-instant', kind: 'cloud', requiresKey: true },
  { id: 'ollama', name: 'Ollama', baseUrl: 'http://localhost:11434/v1', model: 'llama3.2', kind: 'local', requiresKey: false },
  { id: 'lmstudio', name: 'LM Studio', baseUrl: 'http://localhost:1234/v1', model: 'local-model', kind: 'local', requiresKey: false },
  { id: 'transformers', name: 'Transformers.js', baseUrl: '', model: 'onnx-community/Qwen2.5-0.5B-Instruct', kind: 'browser', requiresKey: false },
  { id: 'custom', name: 'OpenAI compatible', baseUrl: '', model: '', kind: 'custom', requiresKey: false },
] as const

export type ProviderId = (typeof PROVIDERS)[number]['id']
export type ProviderDefinition = (typeof PROVIDERS)[number]

export type ModelConnection = {
  id: string
  provider: string
  label: string
  model: string
  baseUrl: string
  hasApiKey: boolean
}

export type ChatMessageInput = {
  role: 'user' | 'assistant' | 'system'
  content: string
}

export function getProvider(id: string): ProviderDefinition {
  return PROVIDERS.find((provider) => provider.id === id) ?? PROVIDERS[PROVIDERS.length - 1]!
}

export function isLoopbackUrl(value: string) {
  try {
    const url = new URL(value)
    return ['localhost', '127.0.0.1', '[::1]', '::1'].includes(url.hostname)
  } catch {
    return false
  }
}

export function runsInBrowser(connection: Pick<ModelConnection, 'provider' | 'baseUrl'>) {
  const kind = getProvider(connection.provider).kind
  return kind === 'local' || kind === 'browser' || isLoopbackUrl(connection.baseUrl)
}
