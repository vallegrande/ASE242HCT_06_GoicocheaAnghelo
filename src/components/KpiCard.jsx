import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import Sparkline from './Sparkline'

export default function KpiCard({
  label,
  value,
  detail,
  icon: Icon,
  trend,
  trendLabel = 'vs. periodo anterior',
  sparkline = [],
  badge,
  accent = 'mint',
}) {
  const hasTrend = Number.isFinite(trend)
  const positive = hasTrend && trend >= 0

  return (
    <article className={`kpi-card kpi-${accent}`}>
      <div className="kpi-top">
        <span className="kpi-label">{label}</span>
        {Icon ? (
          <span className="kpi-icon">
            <Icon size={17} strokeWidth={2} />
          </span>
        ) : null}
      </div>

      <div className="kpi-middle">
        <div>
          <div className={`kpi-value ${value && String(value).length > 9 ? 'kpi-value-text' : ''}`}>
            {value}
          </div>
          <div className="kpi-foot">
            {hasTrend ? (
              <span className={`trend ${positive ? 'positive' : 'negative'}`}>
                {positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
                {`${positive ? '+' : ''}${trend.toFixed(1)}%`}
                <span className="trend-label">{trendLabel}</span>
              </span>
            ) : (
              <span className="trend neutral">{badge || detail}</span>
            )}
            {hasTrend && detail ? <span className="kpi-detail">{detail}</span> : null}
          </div>
        </div>
        {sparkline.length > 1 ? (
          <div className="kpi-spark">
            <Sparkline values={sparkline} color={positive ? '#178974' : '#c05555'} />
          </div>
        ) : null}
      </div>
    </article>
  )
}
