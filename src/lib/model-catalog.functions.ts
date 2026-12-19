import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware'
import { PROVIDERS, getProvider } from '@/components/cascade/providers'
import type { CatalogResult } from './model-catalog-core'
import { sameConnectionEndpoint } from './model-provider-core'

export const listProviderModels = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({
    provider: z.enum(PROVIDERS.map(provider => provider.id)),
    connectionId: z.string().uuid().optional(),
    baseUrl: z.string().max(600),
    apiKey: z.string().max(2000).optional(),
    cursor: z.string().max(8000).optional(),
    search: z.string().max(200).optional(),
  }).parse(input))
  .handler(async ({ context, data }): Promise<CatalogResult> => {
    const { fetchRemoteCatalog } = await import('./model-catalog.server')
    const { decryptApiKey } = await import('./model-providers.server')
    const provider = getProvider(data.provider)
    let apiKey = data.apiKey?.trim() ?? ''
    if (data.connectionId) {
      const { data: connection } = await context.supabase.from('model_connections')
        .select('provider,base_url,encrypted_api_key,key_iv').eq('id', data.connectionId).eq('user_id', context.userId).maybeSingle()
      if (!connection || connection.provider !== provider.id) return { data: null, error: 'not_connected' }
      // Never send a stored credential to a changed endpoint.
      if (!apiKey && connection.encrypted_api_key && connection.key_iv) {
        if (!sameConnectionEndpoint(connection.base_url, data.baseUrl)) return { data: null, error: 'key_required' }
        try { apiKey = await decryptApiKey(connection.encrypted_api_key, connection.key_iv) }
        catch { return { data: null, error: 'key_required' } }
      }
    }
    if (provider.requiresKey && provider.id !== 'openrouter' && !apiKey) return { data: null, error: 'key_required' }
    return fetchRemoteCatalog(provider.id, data.baseUrl, apiKey, data.cursor, data.search)
  })