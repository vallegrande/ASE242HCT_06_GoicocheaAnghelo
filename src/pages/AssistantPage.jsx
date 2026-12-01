import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Bot,
  Database,
  Lightbulb,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Table2,
  User,
} from 'lucide-react'
import {
  CURRENT_PERIOD,
  formatNumber,
  formatPercent,
  formatSignedPercent,
} from '../data/admissionsData'
import {
  applicantsTableLabel,
  dashboardTableLabel,
  getDashboardData,
} from '../services/admissionsApi'
import { askGenie, genieSourceLabel } from '../services/genieApi'

const SUGGESTIONS = [
  '¿Qué carreras tienen mayor demanda?',
  '¿De dónde vienen los postulantes?',
  '¿Qué campañas generan más interés?',
  '¿Cuál es la tasa de admisión?',
  '¿Cómo creció la demanda este periodo?',
]

const WELCOME = {
  role: 'assistant',
  content: 'Hola, soy Genie, el asistente de Databricks. Puedo responder preguntas sobre postulantes, carreras, regiones, campañas y tasas de admisión usando la capa Gold. ¿Qué quieres explorar?',
}

export default function AssistantPage() {
  const [data, setData] = useState(null)
  const [messages, setMessages] = useState([WELCOME])
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    const controller = new AbortController()
    getDashboardData({ period: CURRENT_PERIOD }, { signal: controller.signal })
      .then(setData)
      .catch(() => {})
    return () => controller.abort()
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, loading])

  async function send(value = question) {
    const text = value.trim()
    if (!text || loading) return

    setQuestion('')
    setError('')
    setMessages((current) => [...current, { role: 'user', content: text }])
    setLoading(true)

    try {
      const result = await askGenie(text, data)
      setMessages((current) => [
        ...current,
        {
          role: 'assistant',
          content: result.answer,
          sql: result.sql,
          source: result.source,
        },
      ])
    } catch (err) {
      setError(err.message || 'No se pudo consultar a Genie.')
    } finally {
      setLoading(false)
    }
  }

  function resetChat() {
    setMessages([WELCOME])
    setQuestion('')
    setError('')
  }

  return (
    <div className="space-y-6 assistant-page">
      <section className="page-head">
        <div className="page-head-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> ASISTENCIA INTELIGENTE</div>
          <h1 className="page-title">Asistente Genie</h1>
          <p className="page-subtitle">
            Conversa con tus datos de admisión en lenguaje natural y entiende cada resultado.
          </p>
        </div>
        <div className="head-actions">
          <div className="source-pill">
            <Sparkles size={14} />
            <span>{genieSourceLabel}</span>
          </div>
          <div className="period-select static">
            <Database size={15} />
            <span>{CURRENT_PERIOD}</span>
          </div>
        </div>
      </section>

      <div className="assistant-layout">
        <section className="panel chat-panel">
          <div className="chat-head">
            <div className="chat-head-left">
              <div className="ai-panel-icon"><Bot size={20} /></div>
              <div>
                <h2 className="panel-title">Genie · Admisión</h2>
                <p className="panel-subtitle">
                  <span className="status-dot live" /> {genieSourceLabel}
                </p>
              </div>
            </div>
            <button className="btn-ghost" onClick={resetChat} title="Reiniciar conversación">
              <RotateCcw size={14} /> Reiniciar
            </button>
          </div>

          <div className="chat-window" aria-live="polite">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`chat-message ${message.role === 'user' ? 'from-user' : ''}`}
              >
                <div className={`chat-avatar ${message.role}`}>
                  {message.role === 'assistant' ? <Sparkles size={15} /> : <User size={15} />}
                </div>
                <div className="chat-message-body">
                  <div className={`chat-bubble ${message.role}`}>{message.content}</div>
                  {message.sql ? (
                    <details className="sql-block">
                      <summary><span>SQL generado por Genie</span><ArrowRight size={13} /></summary>
                      <pre>{message.sql}</pre>
                    </details>
                  ) : null}
                </div>
              </div>
            ))}

            {loading ? (
              <div className="chat-message">
                <div className="chat-avatar assistant"><Sparkles size={15} /></div>
                <div className="chat-bubble assistant ai-typing">
                  <span /><span /><span />
                </div>
              </div>
            ) : null}

            {messages.length === 1 ? (
              <div className="chat-suggestions">
                <div className="chat-suggestions-label">PRUEBA CON UNA PREGUNTA</div>
                <div className="chat-suggestions-grid">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      className="suggestion"
                      onClick={() => send(suggestion)}
                      disabled={loading}
                    >
                      <span>{suggestion}</span>
                      <ArrowRight size={13} />
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {error ? <div className="chat-error">{error}</div> : null}
            <div ref={bottomRef} />
          </div>

          <form
            className="chat-form"
            onSubmit={(event) => {
              event.preventDefault()
              send()
            }}
          >
            <div className="ai-input-row">
              <input
                className="field"
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
                placeholder="Escribe tu pregunta sobre admisión..."
                aria-label="Pregunta para Genie"
                disabled={loading}
              />
              <button
                className="btn-primary chat-send"
                type="submit"
                disabled={loading || !question.trim()}
                aria-label="Enviar pregunta"
              >
                <Send size={16} />
              </button>
            </div>
            <p className="chat-note">
              Las respuestas se basan en la tabla Gold configurada. Verifica siempre los resultados antes de tomar decisiones.
            </p>
          </form>
        </section>

        <aside className="assistant-side">
          <section className="panel side-card">
            <div className="side-card-head">
              <Table2 size={16} />
              <h2 className="panel-title">Contexto de datos</h2>
            </div>
            <p className="panel-subtitle">
              Genie consulta la capa Gold de admisión. Estas son las tablas configuradas:
            </p>
            <div className="table-chip">
              <Database size={14} />
              <code>{dashboardTableLabel}</code>
            </div>
            <div className="table-chip">
              <Database size={14} />
              <code>{applicantsTableLabel}</code>
            </div>
            {data ? (
              <div className="side-summary">
                <div><span>Postulantes</span><strong>{formatNumber(data.totals.applicants)}</strong></div>
                <div><span>Admitidos</span><strong>{formatNumber(data.totals.admitted)}</strong></div>
                <div><span>Tasa</span><strong>{formatPercent(data.totals.rate)}</strong></div>
                <div><span>Crecimiento</span><strong>{formatSignedPercent(data.growth)}</strong></div>
              </div>
            ) : null}
          </section>

          <section className="panel side-card">
            <div className="side-card-head">
              <Lightbulb size={16} />
              <h2 className="panel-title">Preguntas que puede responder</h2>
            </div>
            <ul className="side-list">
              <li>Carreras con mayor demanda y evolución.</li>
              <li>Regiones de procedencia de los postulantes.</li>
              <li>Campañas con más vistas, leads y conversión.</li>
              <li>Tasa de admisión y crecimiento por periodo.</li>
              <li>Comparación entre periodos y carreras.</li>
            </ul>
          </section>

          <section className="panel side-card side-note">
            <div className="side-card-head">
              <ShieldCheck size={16} />
              <h2 className="panel-title">Cómo funciona</h2>
            </div>
            <ol className="side-steps">
              <li><span>1</span> Preguntas en lenguaje natural.</li>
              <li><span>2</span> Genie genera y ejecuta SQL seguro en Databricks.</li>
              <li><span>3</span> Recibes la respuesta, el detalle y el SQL generado.</li>
            </ol>
          </section>
        </aside>
      </div>
    </div>
  )
}
