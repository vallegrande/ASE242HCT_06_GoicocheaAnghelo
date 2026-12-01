import { Lightbulb } from 'lucide-react'

export default function QuestionCard({ number, title, description, objective, children }) {
  return (
    <section className="panel question-panel">
      <div className="question-head">
        <div className="question-number">Pregunta {number}</div>
        <h2 className="question-title">{title}</h2>
        <p className="question-description">{description}</p>
        {objective ? (
          <div className="question-objective">
            <Lightbulb size={15} />
            <span><strong>Valor estratégico:</strong> {objective}</span>
          </div>
        ) : null}
      </div>
      <div className="question-body">{children}</div>
    </section>
  )
}
