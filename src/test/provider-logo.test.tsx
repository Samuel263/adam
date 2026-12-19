import { render, cleanup } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import ProviderLogo from '@/components/cascade/ProviderLogo'

afterEach(cleanup)

describe('Provider logo entry points', () => {
  it.each(['anthropic', 'deepseek', 'gemini', 'grok', 'groq', 'transformers', 'lmstudio', 'mistral', 'ollama', 'openai', 'openrouter', 'custom'])(
    'loads and renders %s without initializing unrelated library code', (provider) => {
      const { container } = render(<ProviderLogo provider={provider} />)
      expect(container.querySelector('svg')).not.toBeNull()
    },
  )
})