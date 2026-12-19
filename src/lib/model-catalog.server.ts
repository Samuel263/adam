import { getProvider } from '@/components/cascade/providers'
import { catalogUrl, fetchCatalogPage } from './model-catalog-core'
import type { CatalogResult } from './model-catalog-core'
import { validConnectionEndpoint } from './model-provider-core'
import { isLoopbackUrl } from '@/components/cascade/providers'

export async function fetchRemoteCatalog(providerId: string, baseUrl: string, apiKey: string, cursor?: string, search?: string): Promise<CatalogResult> {
  const provider = getProvider(providerId)
  // Local services stay in the browser; remote credentials stay on the server.
  if (provider.kind === 'local' || (provider.kind === 'custom' && isLoopbackUrl(baseUrl))) return { data: null, error: 'browser_required' }
  try {
    const url = catalogUrl(providerId, baseUrl, cursor, search)
    if (provider.kind === 'custom') {
      if (!validConnectionEndpoint(providerId, baseUrl)) return { data: null, error: 'invalid_url' }
      return fetchCatalogPage(providerId, baseUrl, apiKey, cursor, search)
    }
    const expected = catalogUrl(providerId, provider.baseUrl)
    if (url.protocol !== 'https:' || url.origin !== expected.origin || url.pathname !== expected.pathname) return { data: null, error: 'invalid_url' }
    return fetchCatalogPage(providerId, baseUrl, apiKey, cursor, search)
  } catch { return { data: null, error: 'invalid_url' } }
}