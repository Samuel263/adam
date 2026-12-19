import Anthropic from '@lobehub/icons/es/Anthropic/components/Mono.js'
import DeepSeek from '@lobehub/icons/es/DeepSeek/components/Mono.js'
import Gemini from '@lobehub/icons/es/Gemini/components/Mono.js'
import Grok from '@lobehub/icons/es/Grok/components/Mono.js'
import Groq from '@lobehub/icons/es/Groq/components/Mono.js'
import HuggingFace from '@lobehub/icons/es/HuggingFace/components/Mono.js'
import LmStudio from '@lobehub/icons/es/LmStudio/components/Mono.js'
import Mistral from '@lobehub/icons/es/Mistral/components/Mono.js'
import Ollama from '@lobehub/icons/es/Ollama/components/Mono.js'
import OpenAI from '@lobehub/icons/es/OpenAI/components/Mono.js'
import OpenRouter from '@lobehub/icons/es/OpenRouter/components/Mono.js'
import Svg from './Svg'

const customIcon = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M8 9h8M8 13h5M8 17h3"/></svg>'

export default function ProviderLogo({ provider, size = 20 }: { provider: string; size?: number }) {
  const props = { size, 'aria-hidden': true as const }
  return (
    <span className={`provider-logo provider-${provider}`} aria-hidden="true">
      {provider === 'openai' && <OpenAI {...props} />}
      {provider === 'openrouter' && <OpenRouter {...props} />}
      {provider === 'gemini' && <Gemini {...props} />}
      {provider === 'grok' && <Grok {...props} />}
      {provider === 'anthropic' && <Anthropic {...props} />}
      {provider === 'mistral' && <Mistral {...props} />}
      {provider === 'deepseek' && <DeepSeek {...props} />}
      {provider === 'groq' && <Groq {...props} />}
      {provider === 'ollama' && <Ollama {...props} />}
      {provider === 'lmstudio' && <LmStudio {...props} />}
      {provider === 'transformers' && <HuggingFace {...props} />}
      {!['openai', 'openrouter', 'gemini', 'grok', 'anthropic', 'mistral', 'deepseek', 'groq', 'ollama', 'lmstudio', 'transformers'].includes(provider) && <Svg h={customIcon} />}
    </span>
  )
}
