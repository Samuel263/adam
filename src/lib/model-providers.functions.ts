import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'
import type { Tables } from '@/integrations/supabase/types'
import { PROVIDERS, getProvider, runsInBrowser } from '@/components/cascade/providers'
import type { ModelConnection } from '@/components/cascade/providers'
import { sameConnectionEndpoint, validConnectionEndpoint } from './model-provider-core'
import { decryptApiKey, encryptApiKey, requestRemoteChat } from './model-providers.server'

const fields = 'id,provider,label,model,base_url,encrypted_api_key,key_iv'
const messageSchema = z.object({
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string().min(1).max(40_000),
})
const connectionInput = z.object({
  connectionId: z.string().uuid().optional(),
  provider: z.enum(PROVIDERS.map(provider => provider.id)),
  label: z.string().max(100),
  model: z.string().trim().min(1).max(300),
  baseUrl: z.string().max(600),
  apiKey: z.string().max(2_000).optional(),
})

type ConnectionRow = Pick<Tables<'model_connections'>, 'id' | 'provider' | 'label' | 'model' | 'base_url' | 'encrypted_api_key' | 'key_iv'>
type Result<T> = { data: T | null; error: string | null }

function dto(row: ConnectionRow): ModelConnection {
  return {
    id: row.id,
    provider: row.provider,
    label: row.label,
    model: row.model,
    baseUrl: row.base_url,
    hasApiKey: Boolean(row.encrypted_api_key && row.key_iv),
  }
}

export const listModelConnections = createServerFn({ method: 'GET' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Result<ModelConnection[]>> => {
    const { data, error } = await context.supabase
      .from('model_connections')
      .select(fields)
      .eq('user_id', context.userId)
      .order('updated_at', { ascending: false })
    return error ? { data: null, error: 'unavailable' } : { data: (data ?? []).map(dto), error: null }
  })

export const saveModelConnection = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => connectionInput.parse(input))
  .handler(async ({ context, data }): Promise<Result<ModelConnection>> => {
    const provider = getProvider(data.provider)
    if (!validConnectionEndpoint(provider.id, data.baseUrl)) return { data: null, error: 'invalid_url' }
    let existing: ConnectionRow | null = null
    if (data.connectionId) {
      const { data: row } = await context.supabase
        .from('model_connections')
        .select(fields)
        .eq('id', data.connectionId)
        .eq('user_id', context.userId)
        .maybeSingle()
      existing = row
      if (!existing || existing.provider !== provider.id) return { data: null, error: 'not_connected' }
      if (existing.encrypted_api_key && !sameConnectionEndpoint(existing.base_url, data.baseUrl) && !data.apiKey?.trim()) return { data: null, error: 'key_required' }
    }

    let encrypted = existing?.encrypted_api_key ?? null
    let iv = existing?.key_iv ?? null
    if (data.apiKey?.trim()) {
      try {
        const value = await encryptApiKey(data.apiKey.trim())
        encrypted = value.cipher
        iv = value.iv
      } catch { return { data: null, error: 'save_failed' } }
    }
    if (provider.requiresKey && (!encrypted || !iv)) return { data: null, error: 'key_required' }

    const values = {
      user_id: context.userId,
      provider: provider.id,
      label: data.label.trim() || provider.name,
      model: data.model.trim(),
      base_url: provider.kind === 'browser' ? '' : data.baseUrl.trim(),
      encrypted_api_key: encrypted,
      key_iv: iv,
      updated_at: new Date().toISOString(),
    }
    const query = existing
      ? context.supabase.from('model_connections').update(values).eq('id', existing.id).eq('user_id', context.userId)
      : context.supabase.from('model_connections').insert(values)
    const { data: saved, error } = await query.select(fields).single()
    return error || !saved ? { data: null, error: 'save_failed' } : { data: dto(saved), error: null }
  })

export const deleteModelConnection = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ connectionId: z.string().uuid() }).parse(input))
  .handler(async ({ context, data }): Promise<Result<true>> => {
    const { error } = await context.supabase
      .from('model_connections')
      .delete()
      .eq('id', data.connectionId)
      .eq('user_id', context.userId)
    return error ? { data: null, error: 'unavailable' } : { data: true, error: null }
  })

export const testModelConnection = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => connectionInput.parse(input))
  .handler(async ({ context, data }): Promise<Result<string>> => {
    const provider = getProvider(data.provider)
    if (!validConnectionEndpoint(provider.id, data.baseUrl)) return { data: null, error: 'invalid_url' }
    let apiKey = data.apiKey?.trim() ?? ''
    if (!apiKey && data.connectionId) {
      const { data: existing } = await context.supabase
        .from('model_connections')
        .select(fields)
        .eq('id', data.connectionId)
        .eq('user_id', context.userId)
        .maybeSingle()
      if (!existing || existing.provider !== provider.id) return { data: null, error: 'not_connected' }
      if (existing.encrypted_api_key && existing.key_iv) {
        if (!sameConnectionEndpoint(existing.base_url, data.baseUrl)) return { data: null, error: 'key_required' }
        try { apiKey = await decryptApiKey(existing.encrypted_api_key, existing.key_iv) }
        catch { return { data: null, error: 'key_required' } }
      }
    }
    if (provider.requiresKey && !apiKey) return { data: null, error: 'key_required' }
    const result = await requestRemoteChat({
      provider: provider.id,
      baseUrl: data.baseUrl,
      apiKey,
      model: data.model,
      messages: [{ role: 'user', content: 'Reply with OK.' }],
    })
    return result.content ? { data: result.content, error: null } : { data: null, error: result.error ?? 'unavailable' }
  })

export const generateModelResponse = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    connectionId: z.string().uuid(),
    messages: z.array(messageSchema).min(1).max(60),
  }).parse(input))
  .handler(async ({ context, data }): Promise<{ content: string | null; error: string | null }> => {
    const { data: connection } = await context.supabase
      .from('model_connections')
      .select(fields)
      .eq('id', data.connectionId)
      .eq('user_id', context.userId)
      .maybeSingle()
    if (!connection) return { content: null, error: 'not_connected' }
    if (runsInBrowser(dto(connection))) return { content: null, error: 'browser_required' }
    let apiKey = ''
    if (connection.encrypted_api_key && connection.key_iv) {
      try { apiKey = await decryptApiKey(connection.encrypted_api_key, connection.key_iv) }
      catch { return { content: null, error: 'key_required' } }
    }
    if (getProvider(connection.provider).requiresKey && !apiKey) return { content: null, error: 'key_required' }
    return requestRemoteChat({
      provider: connection.provider,
      baseUrl: connection.base_url,
      apiKey,
      model: connection.model,
      messages: data.messages,
    })
  })
