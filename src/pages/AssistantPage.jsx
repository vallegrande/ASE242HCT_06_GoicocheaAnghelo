
import { useEffect, useRef, useState } from 'react'
import { Bot, Send, Sparkles, User, RotateCcw } from 'lucide-react'
import { askAssistant } from '../services/assistantApi'

// NUEVO: Preguntas sugeridas para el usuario.
const suggestions = [
  '¿Cuáles son nuestras ventas?',
  '¿Qué categoría vende más?',
  '¿Cómo está organizada la arquitectura?',
  '¿Cuántos pedidos tenemos?',
]

// NUEVO: Mensaje inicial del asistente.
const initialMessage = {
  role: 'assistant',
  content: '¡Hola! Soy el asistente de Tienda Analytics. Puedo ayudarte a explorar los indicadores de ventas y explicarte la arquitectura de la plataforma. Por ahora trabajo con datos de demostración.',
}

export default function AssistantPage() {
  // NUEVO: Estados para el chat, la pregunta, la carga y los errores.
  const [messages, setMessages] = useState([initialMessage])
  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const bottomRef = useRef(null)

  // NUEVO: Desplaza automáticamente la conversación al último mensaje.
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // NUEVO: Envía la pregunta al servicio y agrega la respuesta al chat.
  async function sendQuestion(value = question) {
    const text = value.trim()
    if (!text || loading) return

    setQuestion('')
    setError('')
    setMessages((current) => [...current, { role: 'user', content: text }])
    setLoading(true)

    try {
      const result = await askAssistant(text)
      setMessages((current) => [
        ...current,
        { role: 'assistant', content: result.answer },
      ])
    } catch (err) {
      setError(err.message || 'Ocurrió un error al consultar el asistente.')
    } finally {
      setLoading(false)
    }
  }

  // NUEVO: Reinicia el chat y limpia los campos.
  function resetChat() {
    setMessages([initialMessage])
    setError('')
    setQuestion('')
  }

  return (
    <div className="space-y-6">
      <section>
        <div className="eyebrow">ASISTENCIA INTELIGENTE</div>
        <h1 className="page-title">Asistente de analítica</h1>
        <p className="page-subtitle">Explora los datos de la tienda mediante preguntas en lenguaje natural.</p>
      </section>

      <section className="panel max-w-4xl mx-auto p-0 overflow-hidden">
        {/* NUEVO: Encabezado del asistente y botón para reiniciar. */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 grid place-items-center">
              <Bot size={22} />
            </div>
            <div>
              <div className="font-bold text-sm text-slate-700">Tienda AI</div>
              <div className="text-xs text-slate-400 mt-1">
                <span className="status-dot" /> Modo demostración
              </div>
            </div>
          </div>
          <button className="btn-secondary" onClick={resetChat} title="Reiniciar conversación">
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>

        {/* NUEVO: Historial de mensajes e indicador de carga. */}
        <div className="px-4 sm:px-6 py-6 min-h-80 max-h-[460px] overflow-y-auto space-y-5">
          {messages.map((message, index) => (
            <div key={`${index}-${message.role}`} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {message.role === 'assistant' && (
                <div className="w-8 h-8 shrink-0 rounded-full bg-blue-100 text-blue-700 grid place-items-center">
                  <Sparkles size={15} />
                </div>
              )}
              <div className={`chat-bubble ${message.role === 'user' ? 'chat-user' : 'chat-assistant'}`}>
                {message.content}
              </div>
              {message.role === 'user' && (
                <div className="w-8 h-8 shrink-0 rounded-full bg-slate-100 text-slate-600 grid place-items-center">
                  <User size={15} />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 grid place-items-center">
                <Bot size={15} />
              </div>
              <div className="chat-bubble chat-assistant">Analizando tu consulta...</div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* NUEVO: Sugerencias visibles al iniciar la conversación. */}
        {messages.length === 1 && (
          <div className="px-4 sm:px-6 pb-5">
            <div className="text-xs font-bold text-slate-500 mb-3">PRUEBA CON UNA PREGUNTA</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {suggestions.map((item) => (
                <button key={item} className="suggestion" onClick={() => sendQuestion(item)} disabled={loading}>
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* NUEVO: Formulario para enviar preguntas. */}
        <form
          className="border-t border-slate-100 p-4 sm:p-5"
          onSubmit={(event) => {
            event.preventDefault()
            sendQuestion()
          }}
        >
          {error && <p className="text-xs text-red-600 mb-3">{error}</p>}
          <div className="flex items-center gap-2">
            <input
              className="field"
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Escribe tu pregunta sobre la tienda..."
              aria-label="Pregunta para el asistente"
              disabled={loading}
            />
            <button className="btn-primary h-11 w-11 shrink-0 !p-0" type="submit" disabled={loading || !question.trim()} aria-label="Enviar pregunta">
              <Send size={16} />
            </button>
          </div>
          <p className="text-xs text-slate-400 mt-3 text-center">
            Las respuestas actuales son simuladas y pueden no reflejar datos reales.
          </p>
        </form>
      </section>
    </div>
  )
}
