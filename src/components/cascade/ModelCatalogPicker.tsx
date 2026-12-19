import { useEffect, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import { useInfiniteQuery } from '@tanstack/react-query'
import { useServerFn } from '@tanstack/react-start'
import { Command, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { listProviderModels } from '@/lib/model-catalog.functions'
import { fetchCatalogPage, mergeCatalogPages } from '@/lib/model-catalog-core'
import type { CatalogResult } from '@/lib/model-catalog-core'
import { isLoopbackUrl } from './providers'
import type { ModelConnection, ProviderDefinition } from './providers'
import { usePrefs } from './prefs'
import { modelCopy } from './modelCopy'
import Svg from './Svg'
import { IC } from './icons'

export default function ModelCatalogPicker({ provider, editing, baseUrl, apiKey, model, onChange, credentialRevision }: {
  provider: ProviderDefinition; editing: ModelConnection | null; baseUrl: string; apiKey: string
  model: string; onChange: (model: string) => void; credentialRevision: number
}) {
  const { lang, t } = usePrefs()
  const c = modelCopy(lang)
  const [open, setOpen] = useState(false)
  const [manual, setManual] = useState(false)
  const [search, setSearch] = useState('')
  const [remoteSearch, setRemoteSearch] = useState('')
  const [revision, setRevision] = useState(0)
  const list = useServerFn(listProviderModels)
  const browserFetch = provider.kind === 'local' || (provider.kind === 'custom' && isLoopbackUrl(baseUrl))
  const canFetch = provider.id === 'openrouter' || provider.kind === 'browser' || provider.kind === 'local' || Boolean(apiKey.trim() || editing?.hasApiKey) || (provider.kind === 'custom' && Boolean(baseUrl.trim()))
  // Debounce only remote catalog search; no timers rotate or alter visible content.
  useEffect(() => { const timer = setTimeout(() => setRemoteSearch(search), 300); return () => clearTimeout(timer) }, [search])
  const catalog = useInfiniteQuery({
    queryKey: ['provider-catalog', provider.id, baseUrl, editing?.id, revision, credentialRevision, provider.id === 'transformers' ? remoteSearch : ''],
    initialPageParam: null as string | null,
    enabled: canFetch && (open || revision > 0 || credentialRevision > 0),
    queryFn: async ({ pageParam }): Promise<CatalogResult> => {
      if (browserFetch) {
        if (editing?.hasApiKey && !apiKey.trim() && provider.kind === 'custom') return { data: null, error: 'key_required' }
        return fetchCatalogPage(provider.id, baseUrl, apiKey.trim(), pageParam ?? undefined)
      }
      return list({ data: { provider: provider.id, baseUrl, ...(editing ? { connectionId: editing.id } : {}),
        ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}), ...(pageParam ? { cursor: pageParam } : {}),
        ...(provider.id === 'transformers' && remoteSearch ? { search: remoteSearch } : {}),
      } })
    },
    getNextPageParam: (lastPage, pages) => {
      const next = lastPage.data?.nextCursor
      return next && !pages.slice(0, -1).some(page => page.data?.nextCursor === next) ? next : undefined
    },
    retry: false, staleTime: 60_000, gcTime: 0,
  })
  // Small provider catalogs are collected page by page, with no fixed cutoff.
  // The growing Hub is browsed in pages instead of downloading it in full.
  useEffect(() => {
    if (provider.id !== 'transformers' && catalog.hasNextPage && !catalog.isFetching && open) void catalog.fetchNextPage()
  }, [provider.id, catalog.hasNextPage, catalog.isFetching, open, catalog.fetchNextPage])
  const pages = catalog.data?.pages.flatMap(page => page.data ? [page.data] : []) ?? []
  const models = mergeCatalogPages(pages)
  const filtered = models.filter(item => `${item.name} ${item.id}`.toLowerCase().includes(search.toLowerCase()))
  const error = catalog.isError || catalog.data?.pages.some(page => page.error)
  const errorCode = catalog.data?.pages.find(page => page.error)?.error
  const specificError = errorCode ? t(`modelErr_${errorCode}`) : ''
  const catalogError = specificError && specificError !== `modelErr_${errorCode}` ? specificError : c.unavailable
  const selected = models.find(item => item.id === model)

  return (
    <section className="catalog-section">
      <div className="catalog-label"><h4>{c.choose}</h4><button type="button" className="catalog-refresh" disabled={!canFetch || catalog.isFetching} onClick={() => { setRevision(value => value + 1); setOpen(true) }}>{catalog.isFetching ? c.refreshing : c.refresh}</button></div>
      <Popover.Root open={open} onOpenChange={setOpen}>
        <Popover.Trigger asChild>
          <button type="button" className="catalog-trigger" role="combobox" aria-expanded={open} aria-label={c.select}>
            <span><strong>{selected?.name ?? (model || c.select)}</strong>{model && <small>{model}</small>}</span><Svg h={IC.down} />
          </button>
        </Popover.Trigger>
        <Popover.Content className="catalog-popover" sideOffset={6} align="start" collisionPadding={12}>
          <Command className="catalog-command" shouldFilter={false}>
            <CommandInput placeholder={c.searchModels} aria-label={c.searchModels} value={search} onValueChange={setSearch} />
            <CommandList aria-label={c.select}>
              {!canFetch ? <p className="catalog-state">{c.keyFirst}</p> : error ? <p role="alert" className="catalog-state">{catalogError}</p> : catalog.isPending || (catalog.isFetching && !models.length) ? <p role="status" className="catalog-state">{c.refreshing}</p> : !filtered.length ? <p className="catalog-state">{c.noModels}</p> : filtered.map(item => (
                <CommandItem key={item.id} value={item.id} onSelect={() => { onChange(item.id); setOpen(false) }} className="catalog-option">
                  <span><strong>{item.name}</strong>{item.name !== item.id && <small>{item.id}</small>}</span>{model === item.id && <span aria-hidden="true">✓</span>}
                </CommandItem>
              ))}
            </CommandList>
            <div className="catalog-footer"><span>{models.length} {c.loaded}{!error && pages.length > 0 && !catalog.hasNextPage && !catalog.isFetching && <small>{c.complete}</small>}</span>
              {catalog.hasNextPage && <button type="button" disabled={catalog.isFetching} onClick={() => void catalog.fetchNextPage()}>{catalog.isFetching ? c.refreshing : c.more}</button>}
            </div>
          </Command>
        </Popover.Content>
      </Popover.Root>
      <p className="catalog-hint">{provider.kind === 'local' ? c.localNote : provider.kind === 'browser' ? c.browserNote : c.catalogNote}</p>
      <button className="catalog-manual" type="button" aria-expanded={manual} onClick={() => setManual(!manual)}>{c.manual}</button>
      {manual && <label>{c.modelId}<input value={model} maxLength={300} onChange={event => onChange(event.target.value)} placeholder="provider/model" /></label>}
    </section>
  )
}