import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Bot,
  Send,
  Sparkles,
  TrendingDown,
  TrendingUp,
  User,
} from 'lucide-react'
import { askGenie, genieSourceLabel } from '../services/genieApi'
import { formatNumber, formatSignedPercent } from '../data/admissionsData'

const SUGGESTIONS = [
  '¿Qué carreras tienen mayor demanda?',
  '¿De dónde vienen los postulantes?',
  '¿Qué campañas generan más interés?',
]

export default function AiPanel({ data }) {
  const [messages, setMessages] = useState([])
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [messages, loading])

  async function ask(value = question) {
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
        { role: 'assistant', content: result.answer, sql: result.sql },
      ])
    } catch (err) {
      setError(err.message || 'No se pudo consultar a Genie.')
    } finally {
      setLoading(false)
    }
  }

  const growth = data?.growth ?? 0
  const positive = growth >= 0
  const topCareer = data?.topCareer?.career ?? 'Administración'
  const topCampaign = data?.topCampaign?.campaign ?? 'Campaña digital'
  const GrowthIcon = positive ? TrendingUp : TrendingDown

  return (
    <aside className="ai-panel">
      <div className="ai-panel-head">
        <div className="ai-panel-icon">
          <Sparkles size={19} />
        </div>
        <div className="ai-panel-title">
          <h2>Asistente de IA</h2>
          <p>
            <span className="status-dot live" />
            {genieSourceLabel} · {data?.periodLabel ?? 'Periodo actual'}
          </p>
        </div>
        <span className="ai-live-badge"><Bot size={13} /> Genie</span>
      </div>

      <div className="ai-suggestions">
        <div className="ai-suggestions-label">PREGUNTAS SUGERIDAS</div>
        <div className="ai-suggestion-list">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              className="ai-suggestion"
              onClick={() => ask(suggestion)}
              disabled={loading}
            >
              <span>{suggestion}</span>
              <ArrowRight size={13} />
            </button>
          ))}
        </div>
      </div>

      <div className="ai-chat" aria-live="polite">
        <div className="ai-message">
          <div className="ai-avatar assistant"><Sparkles size={13} /></div>
          <div className="ai-bubble assistant">
            Hola, soy Genie. Analicé <strong>{formatNumber(data?.totals?.applicants ?? 0)}</strong> postulantes
            de {data?.periodLabel ?? 'el periodo actual'}. Pregúntame por carreras, regiones o campañas.
          </div>
        </div>

        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`ai-message ${message.role === 'user' ? 'from-user' : ''}`}
          >
            {message.role === 'assistant' ? (
              <div className="ai-avatar assistant"><Sparkles size={13} /></div>
            ) : null}
            <div className={`ai-bubble ${message.role}`}>
              {message.content}
              {message.sql ? (
                <details className="ai-sql">
                  <summary>Ver SQL generado</summary>
                  <pre>{message.sql}</pre>
                </details>
              ) : null}
            </div>
            {message.role === 'user' ? (
              <div className="ai-avatar user"><User size={13} /></div>
            ) : null}
          </div>
        ))}

        {loading ? (
          <div className="ai-message">
            <div className="ai-avatar assistant"><Sparkles size={13} /></div>
            <div className="ai-bubble assistant ai-typing">
              <span /><span /><span />
            </div>
          </div>
        ) : null}

        {error ? <div className="ai-error">{error}</div> : null}
        <div ref={bottomRef} />
      </div>

      <div className={`ai-insight ${positive ? '' : 'negative'}`}>
        <div className="ai-insight-icon"><GrowthIcon size={17} /></div>
        <div>
          <div className="ai-insight-value">
            {formatSignedPercent(growth)} <span>para el próximo periodo</span>
          </div>
          <p>
            {positive
              ? `La demanda crece y ${topCampaign} es la campaña con más interés. ${topCareer} lidera la preferencia.`
              : `La demanda bajó frente al periodo anterior. Refuerza ${topCampaign} y la difusión de ${topCareer}.`}
          </p>
        </div>
      </div>

      <form
        className="ai-form"
        onSubmit={(event) => {
          event.preventDefault()
          ask()
        }}
      >
        <div className="ai-input-row">
          <input
            className="field ai-input"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Pregunta sobre admisión..."
            aria-label="Pregunta para el asistente"
            disabled={loading}
          />
          <button
            type="submit"
            className="ai-send"
            disabled={loading || !question.trim()}
            aria-label="Enviar pregunta"
          >
            <Send size={15} />
          </button>
        </div>
        <div className="ai-form-foot">
          <span>Respuestas generadas por Genie</span>
          <Link to="/asistente">
            Abrir chat completo <ArrowRight size={12} />
          </Link>
        </div>
      </form>
    </aside>
  )
}
