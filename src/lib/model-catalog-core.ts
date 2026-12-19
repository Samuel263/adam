export type CatalogModel = { id: string; name: string }
export type CatalogPage = { models: CatalogModel[]; nextCursor: string | null }
export type CatalogResult = { data: CatalogPage | null; error: string | null }

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? value as Record<string, unknown> : {}
}

export function catalogUrl(provider: string, baseUrl: string, cursor?: string, search = '') {
  const clean = baseUrl.trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '')
  let url: URL
  if (provider === 'gemini') {
    url = new URL('https://generativelanguage.googleapis.com/v1beta/models')
    url.searchParams.set('pageSize', '1000')
    if (cursor) url.searchParams.set('pageToken', cursor)
  } else if (provider === 'transformers') {
    url = new URL(cursor || 'https://huggingface.co/api/models')
    if (url.origin !== 'https://huggingface.co' || url.pathname !== '/api/models') throw new Error('invalid_url')
    url.searchParams.set('filter', 'transformers.js')
    url.searchParams.set('pipeline_tag', 'text-generation')
    url.searchParams.set('limit', '100')
    if (search) url.searchParams.set('search', search)
  } else if (provider === 'ollama') {
    url = new URL(`${clean.replace(/\/v1$/, '')}/api/tags`)
  } else if (provider === 'anthropic') {
    url = new URL(`${clean}/models`)
    url.searchParams.set('limit', '100')
    if (cursor) url.searchParams.set('after_id', cursor)
  } else {
    url = new URL(`${clean}/models`)
    if (provider === 'openrouter') url.searchParams.set('output_modalities', 'all')
    if (cursor) url.searchParams.set('after', cursor)
  }
  return url
}

export function parseCatalogPage(payload: unknown, provider: string, link: string | null = null): CatalogPage {
  const body = record(payload)
  const raw = Array.isArray(payload) ? payload : body['data'] ?? body['models']
  if (!Array.isArray(raw)) throw new Error('invalid_catalog')
  const models = new Map<string, CatalogModel>()
  for (const value of raw) {
    const item = record(value)
    const identifier = item['id'] ?? item['model'] ?? item['name']
    if (typeof identifier !== 'string' || !identifier.trim()) continue
    const id = provider === 'gemini' ? identifier.replace(/^models\//, '') : identifier
    const display = item['display_name'] ?? item['displayName'] ?? item['name']
    models.set(id, { id, name: typeof display === 'string' ? display.replace(/^models\//, '') : id })
  }
  let nextCursor: string | null = null
  if (typeof body['nextPageToken'] === 'string' && body['nextPageToken']) nextCursor = body['nextPageToken']
  else if (body['has_more'] === true && typeof body['last_id'] === 'string' && body['last_id']) nextCursor = body['last_id']
  if (provider === 'transformers' && link) nextCursor = /<([^>]+)>;\s*rel="?next"?/.exec(link)?.[1] ?? null
  return { models: [...models.values()], nextCursor }
}

export function mergeCatalogPages(pages: CatalogPage[]) {
  return [...new Map(pages.flatMap(page => page.models).map(model => [model.id, model])).values()]
    .sort((a, b) => a.name.localeCompare(b.name))
}

export async function fetchCatalogPage(provider: string, baseUrl: string, apiKey: string, cursor?: string, search = ''): Promise<CatalogResult> {
  try {
    const url = catalogUrl(provider, baseUrl, cursor, search)
    const headers: Record<string, string> = {}
    if (apiKey) {
      if (provider === 'anthropic') { headers['x-api-key'] = apiKey; headers['anthropic-version'] = '2023-06-01' }
      else if (provider === 'gemini') headers['x-goog-api-key'] = apiKey
      else headers['Authorization'] = `Bearer ${apiKey}`
    }
    const response = await fetch(url, { headers, redirect: 'manual', signal: AbortSignal.timeout(20_000) })
    if (response.type === 'opaqueredirect' || (response.status >= 300 && response.status < 400)) return { data: null, error: 'catalog_unavailable' }
    if (!response.ok) return { data: null, error: response.status === 401 || response.status === 403 ? 'unauthorized' : response.status === 429 ? 'rate_limit' : 'catalog_unavailable' }
    const data = parseCatalogPage(await response.json(), provider, response.headers.get('link'))
    if (data.nextCursor === cursor) return { data: null, error: 'catalog_unavailable' }
    return { data, error: null }
  } catch { return { data: null, error: 'catalog_unavailable' } }
}