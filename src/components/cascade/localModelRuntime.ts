import type { ChatMessageInput, ModelConnection } from './providers'
import { chatCompletionsUrl, extractChatContent, providerErrorForStatus } from '@/lib/model-provider-core'

type TransformerResult = { generated_text?: string | Array<{ role?: string; content?: string }> }
type Generator = (messages: ChatMessageInput[], options: { max_new_tokens: number }) => Promise<TransformerResult[]>

const generators = new Map<string, Generator>()

async function transformerReply(connection: ModelConnection, messages: ChatMessageInput[]) {
  let generator = generators.get(connection.model)
  if (!generator) {
    const { pipeline, env } = await import('@huggingface/transformers')
    env.allowLocalModels = false
    generator = await pipeline('text-generation', connection.model) as unknown as Generator
    generators.set(connection.model, generator)
  }
  const result = await generator(messages, { max_new_tokens: 512 })
  const generated = result[0]?.generated_text
  if (Array.isArray(generated)) {
    const last = [...generated].reverse().find((message) => message.role === 'assistant')
    return last?.content?.trim() || null
  }
  return generated?.trim() || null
}

export async function requestBrowserChat(
  connection: ModelConnection,
  messages: ChatMessageInput[],
): Promise<{ content: string | null; error: string | null }> {
  try {
    if (connection.provider === 'transformers') {
      const content = await transformerReply(connection, messages)
      return content ? { content, error: null } : { content: null, error: 'empty' }
    }
    const response = await fetch(chatCompletionsUrl(connection.baseUrl), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer local' },
      body: JSON.stringify({ model: connection.model, messages, stream: false }),
      signal: AbortSignal.timeout(60_000),
      redirect: 'error',
    })
    if (!response.ok) return { content: null, error: providerErrorForStatus(response.status) }
    const content = extractChatContent(await response.json())
    return content ? { content, error: null } : { content: null, error: 'empty' }
  } catch {
    return { content: null, error: connection.provider === 'transformers' ? 'transformers_failed' : 'local_unavailable' }
  }
}
