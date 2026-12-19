import type { Language } from './prefs'

// Saludos del home según la hora. Máximo 4 palabras cada uno. `{n}` se reemplaza por el primer nombre del usuario.
// Franjas: morning 5–11 · afternoon 12–18 · evening 19–22 · night 23–4
type Slot = 'morning' | 'afternoon' | 'evening' | 'night'

export const GREETINGS: Record<Language, Record<Slot, string[]>> = {
  es: {
    morning: ['Buenos días, {n}', 'Buen día, {n}', '¿Listo para empezar?', '¿Qué aprendemos hoy?', 'Arranquemos la mañana', '¿Qué tienes en mente?'],
    afternoon: ['Buenas tardes, {n}', '¿Qué quieres saber?', 'Hola, {n}. ¿Qué necesitas?', '¿En qué andas?', 'Buena tarde, {n}', '¿Qué te intriga hoy?'],
    evening: ['Buenas noches, {n}', '¿Qué exploramos esta noche?', 'Hola, {n}. ¿Qué tal?', 'Buena noche, {n}', '¿Cerramos el día?', '¿Alguna duda esta noche?'],
    night: ['Trasnochando, {n}', '¿Aún despierto?', 'Es tarde, {n}', '¿Qué te desvela?', 'Noche de ideas', 'Aquí estoy, {n}'],
  },
  en: {
    morning: ['Good morning, {n}', 'Morning, {n}', 'Ready to start?', 'What shall we learn?', 'Let’s start the day', 'What’s on your mind?'],
    afternoon: ['Good afternoon, {n}', 'Afternoon, {n}', 'Hi, {n}. Need anything?', 'What’s got you curious?', 'How can I help?', 'What are we exploring?'],
    evening: ['Good evening, {n}', 'Evening, {n}', 'What shall we explore?', 'Any questions tonight?', 'Curious about something?', 'Hi, {n}. Ask away'],
    night: ['Up late, {n}?', 'Still awake?', 'It’s late, {n}', 'Can’t sleep? Ask away', 'Late-night ideas?', 'Here for you, {n}'],
  },
  pt: {
    morning: ['Bom dia, {n}', 'Pronto para começar?', 'O que vamos aprender?', 'Vamos começar o dia', 'No que está pensando?', 'Olá, {n}. Bom dia!'],
    afternoon: ['Boa tarde, {n}', 'O que quer saber?', 'Em que posso ajudar?', 'Qual é a dúvida?', 'Tarde de ideias, {n}', 'Olá, {n}. Tudo bem?'],
    evening: ['Boa noite, {n}', 'O que exploramos hoje?', 'Olá, {n}. Boa noite!', 'Alguma pergunta hoje?', 'Vamos fechar o dia?', 'Curioso sobre algo?'],
    night: ['Virando a noite, {n}?', 'Ainda acordado?', 'Já é tarde, {n}', 'Noite de ideias', 'Estou aqui, {n}', 'Sem sono? Pergunte'],
  },
  fr: {
    morning: ['Bonjour, {n}', 'Prêt à commencer ?', 'Que découvrir aujourd’hui ?', 'Lançons la journée !', 'Qu’avez-vous en tête ?', 'Belle matinée, {n}'],
    afternoon: ['Bon après-midi, {n}', 'Que voulez-vous savoir ?', 'Bonjour, {n}. Une question ?', 'Une question en tête ?', 'Comment puis-je aider ?', 'Bel après-midi, {n}'],
    evening: ['Bonsoir, {n}', 'Que découvrons-nous ce soir ?', 'Bonsoir. Une question ?', 'Une question ce soir ?', 'Curieux de quelque chose ?', 'Fermons la journée !'],
    night: ['Encore debout, {n} ?', 'Vous veillez tard ?', 'Il est tard, {n}', 'Idées de nuit ?', 'Je suis là, {n}', 'La nuit porte conseil'],
  },
}

export const slot = (hour: number): Slot => (hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 19 ? 'afternoon' : hour >= 19 && hour < 23 ? 'evening' : 'night')

// `seed` es un número en [0,1) para que el mensaje no cambie en cada render.
export const greet = (lang: Language, name: string, seed: number, date = new Date()) => {
  const list = (GREETINGS[lang] || GREETINGS.es)[slot(date.getHours())]
  const first = (name || '').trim().split(/\s+/)[0]
  const raw = list[Math.floor(seed * list.length) % list.length] ?? list[0]!
  // Sin nombre, quita la coma y el "{n}" para que no quede texto raro.
  return first ? raw.replace('{n}', first) : raw.replace(/,?\s*\{n\}/, '').replace(/\{n\}\s*/, '')
}
