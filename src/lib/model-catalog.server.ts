import { getProvider } from '@/components/cascade/providers'
import { catalogUrl, fetchCatalogPage } from './model-catalog-core'
import type { CatalogResult } from './model-catalog-core'

export async function fetchRemoteCatalog(providerId: string, baseUrl: string, apiKey: string, cursor?: string, search?: string): Promise<CatalogResult> {
  const provider = getProvider(providerId)
  // Known providers use their published hosts. Local and arbitrary hosts are
  // queried by the user's browser, never by the Cloud server.
  if (provider.kind === 'local' || provider.kind === 'custom') return { data: null, error: 'browser_required' }
  try {
    const url = catalogUrl(providerId, baseUrl, cursor, search)
    const expected = catalogUrl(providerId, provider.baseUrl)
    if (url.protocol !== 'https:' || url.origin !== expected.origin || url.pathname !== expected.pathname) return { data: null, error: 'invalid_url' }
    return fetchCatalogPage(providerId, baseUrl, apiKey, cursor, search)
  } catch { return { data: null, error: 'invalid_url' } }
}