import { afterEach, describe, expect, it, vi } from 'vitest'
import { catalogUrl, fetchCatalogPage, mergeCatalogPages, parseCatalogPage } from '@/lib/model-catalog-core'
import { fetchRemoteCatalog } from '@/lib/model-catalog.server'

afterEach(() => vi.unstubAllGlobals())

describe('Complete provider catalogs', () => {
  it('keeps every model, including non-chat models, without a preset or arbitrary cap', () => {
    const models = Array.from({ length: 1500 }, (_, i) => ({ id: `model-${i}` }))
    expect(parseCatalogPage({ data: models }, 'openai').models).toHaveLength(1500)
    expect(catalogUrl('openrouter', 'https://openrouter.ai/api/v1').searchParams.get('output_modalities')).toBe('all')
  })
  it('continues Anthropic pages until the provider says there are no more', () => {
    const first = parseCatalogPage({ data: [{ id: 'claude-a' }], has_more: true, last_id: 'claude-a' }, 'anthropic')
    expect(first.nextCursor).toBe('claude-a')
    expect(catalogUrl('anthropic', 'https://api.anthropic.com/v1', first.nextCursor!).searchParams.get('after_id')).toBe('claude-a')
    expect(parseCatalogPage({ data: [{ id: 'claude-b' }], has_more: false }, 'anthropic').nextCursor).toBeNull()
  })
  it('normalizes Gemini IDs and follows its pagination token', () => {
    const page = parseCatalogPage({ models: [{ name: 'models/gemini-x', displayName: 'Gemini X' }], nextPageToken: 'next' }, 'gemini')
    expect(page.models).toEqual([{ id: 'gemini-x', name: 'Gemini X' }])
    expect(catalogUrl('gemini', '', page.nextCursor!).searchParams.get('pageToken')).toBe('next')
  })
  it('follows Hugging Face next links and rejects foreign cursor destinations', () => {
    const next = 'https://huggingface.co/api/models?cursor=next'
    expect(parseCatalogPage([{ id: 'org/model' }], 'transformers', `<${next}>; rel="next"`).nextCursor).toBe(next)
    expect(() => catalogUrl('transformers', '', 'https://example.com/api/models')).toThrow()
  })
  it('lists only installed local models returned by Ollama, not invented presets', () => {
    expect(catalogUrl('ollama', 'http://localhost:11434/v1').pathname).toBe('/api/tags')
    expect(parseCatalogPage({ models: [{ name: 'llama:latest' }] }, 'ollama').models[0]?.id).toBe('llama:latest')
  })
  it('merges all pages without duplicate choices', () => {
    expect(mergeCatalogPages([{ models: [{ id: 'a', name: 'A' }], nextCursor: 'a' }, { models: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], nextCursor: null }])).toHaveLength(2)
  })
  it('does not report an unavailable catalog as an empty successful one', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 401 })))
    expect((await fetchCatalogPage('openai', 'https://api.openai.com/v1', '')).error).toBe('unauthorized')
  })
  it('never sends server credentials to a changed host or arbitrary local/custom address', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    expect((await fetchRemoteCatalog('openai', 'https://example.com/v1', '')).error).toBe('invalid_url')
    expect((await fetchRemoteCatalog('custom', 'http://127.0.0.1/v1', '')).error).toBe('browser_required')
    expect(fetch).not.toHaveBeenCalled()
  })
})

describe('catalog URL regressions', () => {
  it('can browse Transformers without a base URL', () => {
    expect(catalogUrl('transformers', '', undefined, 'Qwen').origin).toBe('https://huggingface.co')
    expect(catalogUrl('transformers', '', undefined, 'Qwen').searchParams.get('search')).toBe('Qwen')
  })
  it('stops a repeated page cursor instead of fetching forever', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [{ id: 'a' }], has_more: true, last_id: 'a' }))))
    expect((await fetchCatalogPage('anthropic', 'https://api.anthropic.com/v1', '', 'a')).error).toBe('catalog_unavailable')
  })
})


describe('Provider connection regressions', () => {
  it('requests an Anthropic page within its supported page size', () => {
    expect(catalogUrl('anthropic', 'https://api.anthropic.com/v1').searchParams.get('limit')).toBe('100')
  })
  it('fetches remote custom catalogs with their stored credential on the server', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(JSON.stringify({ data: [{ id: 'custom-chat' }] })))
    vi.stubGlobal('fetch', fetch)
    const result = await fetchRemoteCatalog('custom', 'https://models.example.com/v1', 'test-credential')
    expect(result.data?.models).toEqual([{ id: 'custom-chat', name: 'custom-chat' }])
    expect(fetch).toHaveBeenCalledWith(new URL('https://models.example.com/v1/models'), expect.objectContaining({ headers: { Authorization: 'Bearer test-credential' }, redirect: 'manual' }))
  })
  it('refuses catalog redirects without following them', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { location: 'https://other.example.com/models' } })))
    expect((await fetchRemoteCatalog('openrouter', 'https://openrouter.ai/api/v1', 'test-credential')).error).toBe('catalog_unavailable')
  })
  it('rejects private custom catalog addresses without sending a credential', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    expect((await fetchRemoteCatalog('custom', 'https://192.168.1.1/v1', 'test-credential')).error).toBe('invalid_url')
    expect(fetch).not.toHaveBeenCalled()
  })
})
