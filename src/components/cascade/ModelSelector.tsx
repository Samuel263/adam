import { useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import * as Popover from '@radix-ui/react-popover'
import ModelCatalogPicker from './ModelCatalogPicker'
import { modelCopy } from './modelCopy'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useServerFn } from '@tanstack/react-start'
import { deleteModelConnection, listModelConnections, saveModelConnection, testModelConnection } from '@/lib/model-providers.functions'
import ProviderLogo from './ProviderLogo'
import Svg from './Svg'
import { IC } from './icons'
import { usePrefs } from './prefs'
import { PROVIDERS, getProvider, runsInBrowser } from './providers'
import type { ModelConnection, ProviderDefinition } from './providers'
import { requestBrowserChat } from './localModelRuntime'

const closeIcon = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
const checkIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'
const editIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4l11-11-4-4L4 16v4zM13.5 6.5l4 4"/></svg>'
const trashIcon = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/></svg>'

type Translate = ReturnType<typeof usePrefs>['t']

function errorText(code: string, t: Translate) {
  const key = `modelErr_${code}`
  const translated = t(key)
  return translated === key ? t('modelErr_unavailable') : translated
}

function ConnectionForm({ provider, editing, onBack, onSaved }: {
  provider: ProviderDefinition
  editing: ModelConnection | null
  onBack: () => void
  onSaved: (connection: ModelConnection) => void
}) {
  const { t, lang } = usePrefs()
  const c = modelCopy(lang)
  const [advanced, setAdvanced] = useState(provider.kind === 'custom' || provider.kind === 'local')
  const [credentialRevision, setCredentialRevision] = useState(0)
  const [label, setLabel] = useState(editing?.label ?? provider.name)
  const [model, setModel] = useState(editing?.model ?? provider.model)
  const [baseUrl, setBaseUrl] = useState(editing?.baseUrl ?? provider.baseUrl)
  const [apiKey, setApiKey] = useState('')
  const [error, setError] = useState('')
  const [tested, setTested] = useState(false)
  const [testing, setTesting] = useState(false)
  // Change the cache identity without ever putting the credential in a query key.
  useEffect(() => {
    const timer = setTimeout(() => setCredentialRevision(value => value + 1), 300)
    return () => clearTimeout(timer)
  }, [apiKey])
  const save = useServerFn(saveModelConnection)
  const test = useServerFn(testModelConnection)
  const saveMutation = useMutation({ mutationFn: save })
  const testMutation = useMutation({ mutationFn: test })

  const payload = () => ({
    data: {
      ...(editing ? { connectionId: editing.id } : {}),
      provider: provider.id,
      label,
      model,
      baseUrl,
      ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
    },
  })

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setTested(false)
    try {
      const result = await saveMutation.mutateAsync(payload())
      if (result.error || !result.data) return setError(errorText(result.error ?? 'save_failed', t))
      onSaved(result.data)
    } catch { setError(errorText('save_failed', t)) }
  }

  const runTest = async () => {
    setError('')
    setTested(false)
    setTesting(true)
    const draft: ModelConnection = {
      id: editing?.id ?? 'draft', provider: provider.id, label, model, baseUrl, hasApiKey: Boolean(apiKey),
    }
    try {
    const result = runsInBrowser(draft)
      ? await requestBrowserChat(draft, [{ role: 'user', content: 'Reply with OK.' }])
      : await testMutation.mutateAsync(payload())
    setTesting(false)
    if (result.error || !('data' in result ? result.data : result.content)) {
      return setError(errorText(result.error ?? 'unavailable', t))
    }
    setTested(true)
    } catch { setError(errorText('unavailable', t)) }
    finally { setTesting(false) }
  }

  return (
    <form className="connection-form" onSubmit={submit}>
      <button type="button" className="provider-back" onClick={onBack}>← {t('back')}</button>
      <div className="connection-heading">
        <ProviderLogo provider={provider.id} size={30} />
        <div><h3>{provider.name}</h3><p>{t(`providerKind_${provider.kind}`)}</p></div>
      </div>
      <label>{t('connectionName')}
        <input value={label} onChange={(event) => setLabel(event.target.value)} maxLength={100} />
      </label>
      <div className="connection-step"><h4>{c.credentials}</h4><p>{c.credentialsDetail}</p></div>
      <button type="button" className="catalog-manual" aria-expanded={advanced} onClick={() => setAdvanced(!advanced)}>{c.advanced}</button>
      {advanced && provider.kind !== 'browser' && (
        <label>{t('apiUrl')} <span>{t('required')}</span>
          <input type="url" value={baseUrl} onChange={(event) => { setBaseUrl(event.target.value); setTested(false) }} required placeholder="https://api.example.com/v1" />
        </label>
      )}
      {provider.kind !== 'browser' && provider.kind !== 'local' && (
        <label>{t('apiKey')} <span>{provider.requiresKey && !editing?.hasApiKey ? t('required') : t('optional')}</span>
          <input type="password" value={apiKey} onChange={(event) => { setApiKey(event.target.value); setTested(false) }} autoComplete="off"
            placeholder={editing?.hasApiKey ? t('apiKeyKeep') : 'sk-…'} />
        </label>
      )}
      <ModelCatalogPicker provider={provider} editing={editing} baseUrl={baseUrl} apiKey={apiKey} model={model} credentialRevision={credentialRevision} onChange={value => { setModel(value); setTested(false) }} />
      <p className="connection-note">
        {provider.kind === 'browser' ? t('transformersNote') : provider.kind === 'local' ? t('localNote') : provider.kind === 'custom' ? t('customNote') : t('encryptedKeyNote')}
      </p>
      {error && <p className="connection-feedback error" role="alert">{error}</p>}
      {tested && <p className="connection-feedback success" role="status">{t('testOk')}</p>}
      <div className="connection-actions">
        <button type="button" className="secondary" onClick={runTest} disabled={testing || saveMutation.isPending || !model.trim() || (provider.kind !== 'browser' && !baseUrl.trim())}>
          {testing ? t('testing') : t('testConnection')}
        </button>
        <button type="submit" className="primary" disabled={saveMutation.isPending || testing || !model.trim()}>
          {saveMutation.isPending ? t('busy') : t('saveConnection')}
        </button>
      </div>
    </form>
  )
}

function ModelManager({ open, onOpenChange, connections, loading, loadError, onSaved, onDeleted }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  connections: ModelConnection[]
  loading: boolean
  loadError: boolean
  onSaved: (connection: ModelConnection) => void
  onDeleted: (id: string) => void
}) {
  const { t, lang } = usePrefs()
  const c = modelCopy(lang)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('all')
  const [deleteError, setDeleteError] = useState('')
  const [providerId, setProviderId] = useState<string | null>(null)
  const [editing, setEditing] = useState<ModelConnection | null>(null)
  const queryClient = useQueryClient()
  const remove = useServerFn(deleteModelConnection)
  const deleteMutation = useMutation({
    mutationFn: remove,
    onSuccess: (result) => {
      if (result.data) queryClient.invalidateQueries({ queryKey: ['model-connections'] })
    },
  })
  const provider = providerId ? getProvider(providerId) : null
  const visibleProviders = PROVIDERS.filter(item => (category === 'all' || (category === 'local' ? item.kind === 'local' || item.kind === 'browser' : item.kind === category)) && item.name.toLowerCase().includes(search.toLowerCase()))

  useEffect(() => {
    if (!open) { setProviderId(null); setEditing(null) }
  }, [open])

  const edit = (connection: ModelConnection) => {
    setEditing(connection)
    setProviderId(connection.provider)
  }
  const deleteConnection = async (connection: ModelConnection) => {
    if (!window.confirm(t('deleteConnectionConfirm'))) return
    setDeleteError('')
    try {
      const result = await deleteMutation.mutateAsync({ data: { connectionId: connection.id } })
      if (result.data) onDeleted(connection.id)
      else setDeleteError(errorText(result.error ?? 'unavailable', t))
    } catch { setDeleteError(errorText('unavailable', t)) }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="model-overlay" />
        <Dialog.Content className="model-dialog" aria-describedby="model-dialog-description">
          <div className="model-dialog-head">
            <div><Dialog.Title>{t('modelsTitle')}</Dialog.Title><Dialog.Description id="model-dialog-description">{t('modelsDescription')}</Dialog.Description></div>
            <Dialog.Close className="model-close" aria-label={t('close')}><Svg h={closeIcon} /></Dialog.Close>
          </div>
          {provider ? (
            <ConnectionForm key={`${provider.id}-${editing?.id ?? 'new'}`} provider={provider} editing={editing} onBack={() => { setProviderId(null); setEditing(null) }} onSaved={onSaved} />
          ) : (
            <div className="model-browser">
              <div className="model-intro"><span className="model-intro-mark"><Svg h={IC.logo} /></span><div><h3>{c.intro}</h3><p>{c.introDescription}</p></div></div>
              {deleteError && <p className="connection-feedback error" role="alert">{deleteError}</p>}
              <section className="connected-section">
                <h3>{t('yourModels')}</h3>
                {loading ? <p className="model-empty">{t('loading')}</p> : loadError ? <p className="connection-feedback error" role="alert">{t('modelErr_unavailable')}</p> : connections.length ? (
                  <div className="connected-list">{connections.map((connection) => (
                    <div className="connected-row" key={connection.id}>
                      <ProviderLogo provider={connection.provider} />
                      <button type="button" className="connected-edit" onClick={() => edit(connection)}>
                        <span>{connection.label}</span><small>{connection.model}</small>
                      </button>
                      <button type="button" className="icon-action" aria-label={`${t('editConnection')}: ${connection.label}`} onClick={() => edit(connection)}><Svg h={editIcon} /></button>
                      <button type="button" className="icon-action danger" aria-label={`${t('del')}: ${connection.label}`} disabled={deleteMutation.isPending} onClick={() => deleteConnection(connection)}><Svg h={trashIcon} /></button>
                    </div>
                  ))}</div>
                ) : <div className="model-empty"><strong>{c.noConnections}</strong><p>{c.noConnectionsDetail}</p></div>}
              </section>
              <section className="provider-section">
                <h3>{c.available}</h3>
                <input className="provider-search" type="search" aria-label={c.searchProviders} placeholder={c.searchProviders} value={search} onChange={event => setSearch(event.target.value)} />
                <div className="provider-filters" role="group" aria-label={c.available}>{(['all', 'cloud', 'local', 'custom'] as const).map(key => <button type="button" key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>{c[key]}</button>)}</div>
                {!visibleProviders.length && <p className="model-empty">{c.emptySearch}</p>}
                <div className="provider-grid">{visibleProviders.map((item) => (
                  <button type="button" className="provider-card" key={item.id} onClick={() => { setEditing(null); setProviderId(item.id) }}>
                    <ProviderLogo provider={item.id} size={26} />
                    <span>{item.name}</span><small>{t(`providerKind_${item.kind}`)}</small>
                  </button>
                ))}</div>
              </section>
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export default function ModelSelector({ onActiveChange }: { onActiveChange: (connection: ModelConnection | null) => void }) {
  const { t } = usePrefs()
  const [open, setOpen] = useState(false)
  const [managerOpen, setManagerOpen] = useState(false)
  const [activeId, setActiveId] = useState('cascade')
  const queryClient = useQueryClient()
  const list = useServerFn(listModelConnections)
  const { data: connections = [], isLoading, isError } = useQuery({
    queryKey: ['model-connections'],
    queryFn: async () => {
      const result = await list()
      if (result.error || !result.data) throw new Error(result.error ?? 'unavailable')
      return result.data
    },
    retry: false,
  })
  const active = connections.find((connection) => connection.id === activeId) ?? null

  useEffect(() => {
    try { setActiveId(localStorage.getItem('cascade-model') ?? 'cascade') } catch { /* storage can be unavailable */ }
  }, [])
  useEffect(() => { onActiveChange(active) }, [active, onActiveChange])
  useEffect(() => {
    if (activeId !== 'cascade' && !isLoading && !isError && !active) select('cascade')
  }, [activeId, active, isLoading, isError])


  function select(id: string) {
    setActiveId(id)
    try { localStorage.setItem('cascade-model', id) } catch { /* storage can be unavailable */ }
    onActiveChange(connections.find((connection) => connection.id === id) ?? null)
    setOpen(false)
  }
  const saved = async (connection: ModelConnection) => {
    queryClient.setQueryData<ModelConnection[]>(['model-connections'], current => [connection, ...(current ?? []).filter(item => item.id !== connection.id)])
    setActiveId(connection.id)
    try { localStorage.setItem('cascade-model', connection.id) } catch { /* storage unavailable */ }
    onActiveChange(connection)
    setOpen(false)
    await queryClient.invalidateQueries({ queryKey: ['model-connections'] })
    setManagerOpen(false)
  }
  const deleted = (id: string) => { if (id === activeId) select('cascade') }

  return (
    <div className="model-root">
      <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Portal><Popover.Content className="model-pop" role="menu" side="top" align="end" sideOffset={13} collisionPadding={12}>
          <div className="model-pop-label">{t('modelsTitle')}</div>
          <button type="button" role="menuitemradio" aria-checked={!active} className="model-choice" onClick={() => select('cascade')}>
            <span className="cascade-mini"><Svg h={IC.logo} /></span>
            <span className="model-choice-text"><span>Adam</span><small>{t('defaultModel')}</small></span>
            {!active && <Svg h={checkIcon} />}
          </button>
          {connections.map((connection) => (
            <button type="button" role="menuitemradio" aria-checked={activeId === connection.id} className="model-choice" key={connection.id} onClick={() => select(connection.id)}>
              <ProviderLogo provider={connection.provider} />
              <span className="model-choice-text"><span>{connection.label}</span><small>{connection.model}</small></span>
              {activeId === connection.id && <Svg h={checkIcon} />}
            </button>
          ))}
          <div className="model-pop-sep" />
          <button type="button" role="menuitem" className="model-manage" onClick={() => { setOpen(false); setManagerOpen(true) }}>
            <Svg h={IC.plus} />{t('connectProvider')}
          </button>
      </Popover.Content></Popover.Portal>
      <Popover.Trigger asChild><button type="button" className="model" aria-label={t('model')} aria-haspopup="menu" aria-expanded={open}>
        {active && <ProviderLogo provider={active.provider} size={15} />}
        <span className="model-name">{active?.model ?? t('model')}</span><Svg h={IC.down} />
      </button></Popover.Trigger>
      </Popover.Root>
      <ModelManager open={managerOpen} onOpenChange={setManagerOpen} connections={connections} loading={isLoading} loadError={isError} onSaved={saved} onDeleted={deleted} />
    </div>
  )
}
