import { useId } from 'react'

export default function Sparkline({
  values = [],
  width = 96,
  height = 34,
  color = '#178974',
  fill = 'rgba(23, 137, 116, 0.12)',
}) {
  const gradientId = useId().replaceAll(':', '')
  const data = values.length > 1 ? values : [0, ...(values.length ? values : [0])]
  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = max - min || 1
  const padding = 3
  const points = data.map((value, index) => {
    const x = padding + (index / (data.length - 1)) * (width - padding * 2)
    const y = height - padding - ((value - min) / span) * (height - padding * 2)
    return { x, y }
  })
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x.toFixed(1)},${point.y.toFixed(1)}`).join(' ')
  const area = `${line} L${points.at(-1).x.toFixed(1)},${height} L${points[0].x.toFixed(1)},${height} Z`
  const last = points.at(-1)

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label="Tendencia del indicador"
      className="sparkline"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.26" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last.x} cy={last.y} r="2.6" fill={color} stroke="#fff" strokeWidth="1.4" />
    </svg>
  )
}
