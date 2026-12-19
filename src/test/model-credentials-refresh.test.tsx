import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ list: vi.fn() }))
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }))
vi.mock('@/lib/model-catalog.functions', () => ({ listProviderModels: state.list }))
vi.mock('@/components/cascade/prefs', () => ({ usePrefs: () => ({ lang: 'en', t: (key: string) => key }) }))
import ModelCatalogPicker from '@/components/cascade/ModelCatalogPicker'
import { getProvider } from '@/components/cascade/providers'

afterEach(() => { cleanup(); vi.clearAllMocks() })

it('refreshes an OpenAI catalog when the credential revision changes without retaining keys in cache identities', async () => {
  state.list.mockResolvedValue({ data: { models: [{ id: 'gpt-example', name: 'GPT example' }], nextCursor: null }, error: null })
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const view = (apiKey: string, credentialRevision: number) => <QueryClientProvider client={client}><ModelCatalogPicker provider={getProvider('openai')} editing={null} baseUrl="https://api.openai.com/v1" apiKey={apiKey} model="gpt-example" credentialRevision={credentialRevision} onChange={() => {}} /></QueryClientProvider>
  const { rerender } = render(view('test-key-one', 1))
  await waitFor(() => expect(state.list).toHaveBeenCalledWith({ data: { provider: 'openai', baseUrl: 'https://api.openai.com/v1', apiKey: 'test-key-one' } }))
  await screen.findByText('GPT example')
  rerender(view('test-key-two', 2))
  await waitFor(() => expect(state.list).toHaveBeenLastCalledWith({ data: { provider: 'openai', baseUrl: 'https://api.openai.com/v1', apiKey: 'test-key-two' } }))
  expect(JSON.stringify(client.getQueryCache().getAll().map(query => query.queryKey))).not.toContain('test-key')
})
