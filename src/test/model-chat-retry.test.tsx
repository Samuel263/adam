import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { User } from '@supabase/supabase-js'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({ reply: vi.fn(), update: vi.fn(), remove: vi.fn(), alert: vi.fn() }))
vi.mock('@tanstack/react-start', () => ({ useServerFn: (fn: unknown) => fn }))
vi.mock('@/lib/model-providers.functions', () => ({ generateModelResponse: vi.fn() }))
vi.mock('@/components/cascade/localModelRuntime', () => ({ requestBrowserChat: state.reply }))
vi.mock('@/components/cascade/prefs', () => ({ usePrefs: () => ({ t: (key: string) => key, lang: 'en' }) }))
vi.mock('@/components/cascade/ProfileMenu', () => ({ default: () => null }))
vi.mock('@/components/cascade/ModelSelector', async () => {
  const { useEffect } = await import('react')
  return { default: ({ onActiveChange }: { onActiveChange: (value: unknown) => void }) => {
    useEffect(() => { onActiveChange({ id: 'connection', provider: 'ollama', baseUrl: 'http://localhost:11434/v1', model: 'local-test', label: 'Local', hasApiKey: false }) }, [onActiveChange])
    return null
  } }
})
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  from: (table: string) => {
    const query = {
      select: () => query, eq: () => query,
      order: async () => ({ data: table === 'chats' ? [{ id: 'chat', title: 'Existing chat' }] : [
        { id: 'user-message', role: 'user', content: 'Original question', chat_id: 'chat' },
        { id: 'answer', role: 'assistant', content: 'Original answer', chat_id: 'chat' },
      ] }),
      update: (value: unknown) => { state.update(value); return query },
      delete: () => { state.remove(); return query },
      single: async () => ({ data: { id: 'answer', role: 'assistant', content: 'Replacement answer', chat_id: 'chat' }, error: null }),
    }
    return query
  },
} }))

import Home from '@/components/cascade/Home'

beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('alert', state.alert)
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

async function openChat() {
  const user = { id: 'test-user', email: 'test@example.com', user_metadata: {} } as User
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })}><Home user={user} /></QueryClientProvider>)
  fireEvent.click(await screen.findByText('Existing chat'))
  await screen.findByText('Original answer')
}

describe('Selected model regeneration', () => {
  it('keeps the previous answer when the model fails and does not delete it', async () => {
    state.reply.mockResolvedValue({ content: null, error: 'unavailable' })
    await openChat()
    fireEvent.click(screen.getByRole('button', { name: 'regen' }))
    await waitFor(() => expect(state.alert).toHaveBeenCalled())
    expect(screen.getByText('Original answer')).toBeVisible()
    expect(state.remove).not.toHaveBeenCalled()
    expect(state.update).not.toHaveBeenCalled()
  })
  it('replaces the answer only after the model succeeds and sends just its preceding history', async () => {
    state.reply.mockResolvedValue({ content: 'Replacement answer', error: null })
    await openChat()
    fireEvent.click(screen.getByRole('button', { name: 'regen' }))
    expect(await screen.findByText('Replacement answer')).toBeVisible()
    expect(state.reply.mock.calls[0]?.[1]).toEqual([{ role: 'user', content: 'Original question' }])
    expect(state.update).toHaveBeenCalledWith({ content: 'Replacement answer' })
    expect(state.remove).not.toHaveBeenCalled()
  })
})
