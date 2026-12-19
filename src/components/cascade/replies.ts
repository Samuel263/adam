import type { Language } from './prefs'

type LocalizedReply = { a: string; r: string[] }
type Reply = Record<Language, LocalizedReply>

// Cada respuesta existe en todos los idiomas; `a` es el texto y `r` las preguntas relacionadas.
export const REPLIES: Reply[] = [
  {
    es: { a: '¡Hola! ¿En qué puedo ayudarte hoy?', r: ['En qué puedo ayudarte hoy', 'Qué te gustaría consultar', 'Quieres conversar o resolver alguna duda', 'Necesitas ayuda con algo en particular', 'Quieres explorar algún tema nuevo'] },
    en: { a: 'Hi! How can I help you today?', r: ['How can you help me today', 'What would you like to look up', 'Do you want to chat or solve a question', 'Do you need help with something specific', 'Want to explore a new topic'] },
    pt: { a: 'Olá! Em que posso ajudar hoje?', r: ['Em que posso ajudar hoje', 'O que você gostaria de consultar', 'Quer conversar ou resolver alguma dúvida', 'Precisa de ajuda com algo em particular', 'Quer explorar um tema novo'] },
    fr: { a: 'Bonjour ! Comment puis-je vous aider aujourd’hui ?', r: ['Comment pouvez-vous m’aider aujourd’hui', 'Que souhaitez-vous consulter', 'Voulez-vous discuter ou résoudre une question', 'Avez-vous besoin d’aide pour quelque chose de précis', 'Voulez-vous explorer un nouveau sujet'] },
  },
  {
    es: { a: 'Buena pregunta. Esta es una respuesta de ejemplo: aquí aparecerá la información que busques, con datos relevantes y fuentes. ¿Quieres que profundice en algún punto?', r: ['Puedes explicarlo con más detalle', 'Cuáles son los puntos más importantes', 'Hay algún ejemplo práctico', 'Qué alternativas existen', 'Cómo puedo empezar con esto'] },
    en: { a: 'Good question. This is a sample answer: the information you look for will appear here, with relevant data and sources. Want me to go deeper on any point?', r: ['Can you explain it in more detail', 'What are the most important points', 'Is there a practical example', 'What alternatives exist', 'How can I get started with this'] },
    pt: { a: 'Boa pergunta. Esta é uma resposta de exemplo: aqui aparecerá a informação que você procura, com dados relevantes e fontes. Quer que eu aprofunde algum ponto?', r: ['Você pode explicar com mais detalhes', 'Quais são os pontos mais importantes', 'Há algum exemplo prático', 'Que alternativas existem', 'Como posso começar com isso'] },
    fr: { a: 'Bonne question. Ceci est une réponse d’exemple : ici apparaîtront les informations recherchées, avec des données pertinentes et des sources. Voulez-vous que j’approfondisse un point ?', r: ['Pouvez-vous expliquer plus en détail', 'Quels sont les points les plus importants', 'Y a-t-il un exemple pratique', 'Quelles alternatives existent', 'Comment puis-je commencer'] },
  },
  {
    es: { a: 'Entendido. Por ahora respondo con mensajes predefinidos, pero la conversación queda guardada en tu cuenta para que puedas retomarla cuando quieras.', r: ['Qué más puedes hacer por mí', 'Cómo se guardan mis chats', 'Puedes resumir esta conversación', 'Cómo empiezo un chat nuevo', 'Qué temas puedo consultar'] },
    en: { a: 'Got it. For now I reply with predefined messages, but the conversation is saved to your account so you can pick it up whenever you want.', r: ['What else can you do for me', 'How are my chats saved', 'Can you summarize this conversation', 'How do I start a new chat', 'What topics can I ask about'] },
    pt: { a: 'Entendido. Por enquanto respondo com mensagens predefinidas, mas a conversa fica salva na sua conta para você retomá-la quando quiser.', r: ['O que mais você pode fazer por mim', 'Como meus chats são salvos', 'Você pode resumir esta conversa', 'Como começo um novo chat', 'Que temas posso consultar'] },
    fr: { a: 'Compris. Pour l’instant je réponds avec des messages prédéfinis, mais la conversation est enregistrée dans votre compte pour que vous puissiez la reprendre quand vous voulez.', r: ['Que pouvez-vous faire d’autre pour moi', 'Comment mes chats sont-ils enregistrés', 'Pouvez-vous résumer cette conversation', 'Comment démarrer un nouveau chat', 'Quels sujets puis-je consulter'] },
  },
  {
    es: { a: 'Gracias por tu mensaje. Puedo ayudarte a resumir un texto, comparar opciones o explicar un tema paso a paso. Cuéntame un poco más y lo vemos.', r: ['Resume un tema por mí', 'Compara dos opciones', 'Explícame algo paso a paso', 'Dame ideas para empezar', 'Qué más necesitas saber de mí'] },
    en: { a: 'Thanks for your message. I can help you summarize a text, compare options or explain a topic step by step. Tell me a bit more and we’ll sort it out.', r: ['Summarize a topic for me', 'Compare two options', 'Explain something step by step', 'Give me ideas to get started', 'What else do you need to know about me'] },
    pt: { a: 'Obrigado pela mensagem. Posso ajudar a resumir um texto, comparar opções ou explicar um tema passo a passo. Conte-me um pouco mais e vemos juntos.', r: ['Resuma um tema para mim', 'Compare duas opções', 'Explique algo passo a passo', 'Dê-me ideias para começar', 'O que mais você precisa saber de mim'] },
    fr: { a: 'Merci pour votre message. Je peux vous aider à résumer un texte, comparer des options ou expliquer un sujet pas à pas. Dites-m’en un peu plus et nous verrons.', r: ['Résumez un sujet pour moi', 'Comparez deux options', 'Expliquez-moi quelque chose pas à pas', 'Donnez-moi des idées pour commencer', 'Que devez-vous savoir de plus sur moi'] },
  },
]

const GREET = /^\s*(hola|buenas|buenos|hey|hi|hello|olá|ola|bonjour|salut)(?!\p{L})/iu

export const pick = (text: string, lang: Language = 'es', avoid?: string) => {
  let i = GREET.test(text) ? 0 : 1 + ([...text].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 3)
  // Al regenerar, `avoid` es la respuesta actual: se elige otra distinta.
  const current = REPLIES[i] ?? REPLIES[1]!
  if (avoid && Object.values(current).some((value) => value.a === avoid)) i = (i + 1) % REPLIES.length
  return (REPLIES[i] ?? REPLIES[1]!)[lang].a
}

// Busca la respuesta en cualquier idioma (los chats guardados pueden estar en otro) y devuelve las sugerencias en el idioma actual.
export const relatedFor = (content: string, lang: Language = 'es') => {
  const i = REPLIES.findIndex((reply) => Object.values(reply).some((value) => value.a === content))
  return (REPLIES[i < 0 ? 1 : i] ?? REPLIES[1]!)[lang].r
}
