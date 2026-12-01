import { buildGenieAnswer } from '../data/admissionsData'

const USE_MOCK = String(import.meta.env.VITE_USE_MOCK ?? 'true').toLowerCase() !== 'false'

export const isGenieMockMode = USE_MOCK
export const genieSourceLabel = USE_MOCK ? 'Genie · demostración' : 'Databricks Genie'

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function askGenie(question, dashboardData, options = {}) {
  const { signal } = options

  if (USE_MOCK) {
    await sleep(650)
    return {
      ...buildGenieAnswer(question, dashboardData),
      source: 'mock',
    }
  }

  const response = await fetch('/api/genie', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
    signal,
  })

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload.error || `Genie respondió con HTTP ${response.status}.`)
  }

  const payload = await response.json()

  return {
    answer: payload.answer || 'Genie no devolvió una respuesta de texto.',
    sql: payload.sql || '',
    conversationId: payload.conversationId,
    suggestedQuestions: payload.suggestedQuestions || [],
    source: 'databricks',
  }
}
