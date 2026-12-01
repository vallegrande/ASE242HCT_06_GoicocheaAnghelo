export default function ChartCard({ title, subtitle, action, children, className = '' }) {
  return (
    <article className={`chart-card ${className}`.trim()}>
      <div className="chart-card-head">
        <div>
          <h3 className="chart-card-title">{title}</h3>
          {subtitle ? <p className="chart-card-subtitle">{subtitle}</p> : null}
        </div>
        {action ? <div className="chart-card-action">{action}</div> : null}
      </div>
      <div className="chart-card-body">{children}</div>
    </article>
  )
}
