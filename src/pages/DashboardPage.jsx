import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Building2,
  GraduationCap,
  Layers,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import ChartCard from '../components/ChartCard'
import KpiCard from '../components/KpiCard'
import QuestionCard from '../components/QuestionCard'
import {
  getChartDataPorPeriodoModalidad,
  getPregunta1Inclusion,
  getPregunta2AltaDemanda,
  getPregunta3Modalidades,
  getResumenGeneral,
  getTopEscuelasChart,
} from '../data/vacantes'
import { formatDecimal, formatNumber, formatPercent, formatSigned, shortText } from '../utils/format'

const COLORS = {
  navy: '#14243a',
  teal: '#3b8c7a',
  tealSoft: '#9cc5bd',
  sky: '#5b8fd9',
  amber: '#d4942a',
  rose: '#c75b6f',
  slate: '#8a9bb0',
  grid: '#e8eef4',
}

function TooltipBox({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip-title">{label}</div>
      {payload.map((entry) => (
        <div key={entry.dataKey} className="chart-tooltip-row">
          <span style={{ color: entry.color }}>{entry.name || entry.dataKey}</span>
          <strong>{formatNumber(entry.value)}</strong>
        </div>
      ))}
    </div>
  )
}

export default function DashboardPage() {
  const [topN, setTopN] = useState(10)
  const resumen = useMemo(() => getResumenGeneral(), [])
  const periodoChart = useMemo(() => getChartDataPorPeriodoModalidad(), [])
  const topEscuelas = useMemo(() => getTopEscuelasChart(topN), [topN])
  const pregunta1 = useMemo(() => getPregunta1Inclusion(), [])
  const pregunta2 = useMemo(() => getPregunta2AltaDemanda(), [])
  const pregunta3 = useMemo(() => getPregunta3Modalidades(), [])

  const p1Chart = pregunta1.byModalidad.map((m) => ({
    modalidad: shortText(m.modalidad.replace('DEPORTISTAS CALIFICADOS DE ALTO NIVEL', 'Deportistas alto nivel').replace('PERSONAS CON DISCAPACIDAD', 'Personas con discapacidad').replace('COMUNIDADES NATIVAS', 'Comunidades nativas').replace('VICTIMAS DEL TERRORISMO', 'Víctimas del terrorismo').replace('DEPORTISTA CALIFICADO', 'Deportista calificado'), 22),
    modalidadCompleta: m.modalidad,
    '2026-1': m.byPeriodo.find((p) => p.periodo === '2026-1')?.planificadas || 0,
    '2026-2': m.byPeriodo.find((p) => p.periodo === '2026-2')?.planificadas || 0,
    '2027-1 (proy.)': m.proyectado20271,
    '2027-2 (proy.)': m.proyectado20272,
  }))

  const p2Chart = [...pregunta2.ranked]
    .sort((a, b) => b.variacion - a.variacion)
    .slice(0, 12)
    .map((e) => ({
      escuela: shortText(e.escuela, 24),
      escuelaCompleta: e.escuela,
      variacion: e.variacion,
      ofertadas: e.ofertadas,
      planificadas: e.planificadas,
    }))

  const p3TipoChart = pregunta3.byTipo.map((t) => ({
    tipo: t.tipo,
    ofertadas: t.ofertadas,
    planificadas: t.planificadas,
    share: t.share,
    avgVariacion: t.avgVariacion,
  }))

  return (
    <div className="dashboard-page">
      <section className="page-head">
        <div className="page-head-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> PLANIFICACIÓN ACADÉMICA</div>
          <h1 className="page-title">Dashboard predictivo de vacantes</h1>
          <p className="page-subtitle">
            Análisis de 973 registros sintéticos de planificación de vacantes (2026-1 y 2026-2) para anticipar demanda,
            identificar variaciones por escuela y optimizar la distribución por modalidad de admisión.
          </p>
        </div>
        <div className="head-actions">
          <div className="source-pill"><BarChart3 size={14} /> CSV: Planificación Vacantes</div>
          <div className="period-select static"><Layers size={14} /> 2 periodos</div>
        </div>
      </section>

      <section className="kpi-grid">
        <KpiCard
          label="Vacantes ofertadas"
          value={formatNumber(resumen.totalOfertadas)}
          badge="Total 2026-1 y 2026-2"
          icon={Users}
        />
        <KpiCard
          label="Vacantes planificadas"
          value={formatNumber(resumen.totalPlanificadas)}
          badge={`${formatSigned(((resumen.totalPlanificadas - resumen.totalOfertadas) / resumen.totalOfertadas) * 100, 1)}% vs ofertadas`}
          icon={Target}
          accent="navy"
        />
        <KpiCard
          label="Variación promedio"
          value={formatSigned(resumen.avgVariacion, 2)}
          badge="Por registro escuela-modalidad"
          icon={TrendingUp}
        />
        <KpiCard
          label="Cobertura analizada"
          value={`${resumen.escuelas}`}
          badge={`${resumen.modalidades} modalidades de admisión`}
          icon={GraduationCap}
          accent="navy"
        />
      </section>

      <section className="overview-grid">
        <ChartCard
          title="Vacantes por periodo"
          subtitle="Comparación de vacantes ofertadas vs planificadas simuladas"
        >
          <div className="chart-h-280">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={periodoChart} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid stroke={COLORS.grid} strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="periodo" tick={{ fill: '#5b6b80', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#5b6b80', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip content={<TooltipBox />} />
                <Legend />
                <Bar dataKey="ofertadas" name="Ofertadas" fill={COLORS.tealSoft} radius={[6, 6, 0, 0]} />
                <Bar dataKey="planificadas" name="Planificadas" fill={COLORS.navy} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Escuelas con mayor oferta"
          subtitle="Top escuelas por vacantes ofertadas"
          action={
            <select className="mini-select" value={topN} onChange={(e) => setTopN(Number(e.target.value))}>
              <option value={8}>Top 8</option>
              <option value={10}>Top 10</option>
              <option value={12}>Top 12</option>
            </select>
          }
        >
          <div className="chart-h-280">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topEscuelas} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid stroke={COLORS.grid} strokeDasharray="4 4" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#5b6b80', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="escuela" width={150} tick={{ fill: '#5b6b80', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<TooltipBox />} />
                <Bar dataKey="ofertadas" name="Ofertadas" fill={COLORS.teal} radius={[0, 6, 6, 0]} barSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </section>

      <QuestionCard
        number={1}
        title="¿Cuál será la demanda de vacantes para las modalidades de inclusión social en 2027-1 y 2027-2?"
        description="Analiza la evolución de modalidades de inclusión (Personas con Discapacidad, Comunidades Nativas, Víctimas del Terrorismo, Deportista Calificado y Deportistas Calificados de Alto Nivel) considerando su variación histórica entre 2026-1 y 2026-2. La proyección estima vacantes planificadas futuras para anticipar recursos de accesibilidad, becas, acompañamiento y capacidad institucional."
        objective="Planificar infraestructura inclusiva, presupuesto de apoyos especiales y capacitación docente con anticipación, asegurando cumplimiento de políticas de equidad."
      >
        <div className="question-grid">
          <ChartCard title="Proyección por modalidad de inclusión" subtitle="Planificadas históricas y proyección estimada">
            <div className="chart-h-320">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={p1Chart} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                  <CartesianGrid stroke={COLORS.grid} strokeDasharray="4 4" vertical={false} />
                  <XAxis dataKey="modalidad" tick={{ fill: '#5b6b80', fontSize: 11 }} axisLine={false} tickLine={false} interval={0} angle={-12} textAnchor="end" height={58} />
                  <YAxis tick={{ fill: '#5b6b80', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<TooltipBox />} />
                  <Legend />
                  <Bar dataKey="2026-1" fill="#c7d7e2" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="2026-2" fill={COLORS.tealSoft} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="2027-1 (proy.)" fill={COLORS.teal} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="2027-2 (proy.)" fill={COLORS.navy} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <div className="insight-stack">
            <div className="insight-card">
              <div className="insight-label">Total planificado inclusión</div>
              <div className="insight-value">{formatNumber(pregunta1.totales.planificadas)}</div>
              <div className="insight-meta">Proyección 2027-1: <strong>{formatNumber(pregunta1.totales.proyectado20271)}</strong> · 2027-2: <strong>{formatNumber(pregunta1.totales.proyectado20272)}</strong></div>
            </div>
            <div className="table-wrap compact">
              <table className="data-table">
                <thead>
                  <tr><th>Modalidad</th><th>Plan. 2026</th><th>Var. prom.</th><th>Proy. 2027-1</th></tr>
                </thead>
                <tbody>
                  {pregunta1.byModalidad.map((m) => (
                    <tr key={m.modalidad}>
                      <td>{shortText(m.modalidad, 34)}</td>
                      <td>{formatNumber(m.planificadas)}</td>
                      <td className={m.avgVariacion >= 0 ? 'positive' : 'negative'}>{formatSigned(m.avgVariacion, 2)}</td>
                      <td><strong>{formatNumber(m.proyectado20271)}</strong></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </QuestionCard>

      <QuestionCard
        number={2}
        title="¿Qué escuelas de alta demanda experimentarán mayor variación o riesgo de saturación en los próximos periodos?"
        description="Identifica escuelas con oferta alta (≥100 vacantes) y compara su variación planificada acumulada. Las escuelas con variación positiva sostenida señalan expansión y posible presión sobre infraestructura; las de variación negativa indican contracción, riesgo de vacantes ociosas y oportunidad de reasignación de recursos."
        objective="Priorizar inversión en infraestructura, contratación docente y reasignación presupuestal entre escuelas en expansión y contracción."
      >
        <div className="question-grid">
          <ChartCard title="Variación acumulada en escuelas de alta demanda" subtitle="Positivo = expansión, negativo = contracción">
            <div className="chart-h-360">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={p2Chart} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke={COLORS.grid} strokeDasharray="4 4" horizontal={false} />
                  <XAxis type="number" tick={{ fill: '#5b6b80', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="escuela" width={155} tick={{ fill: '#5b6b80', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip content={<TooltipBox />} />
                  <Bar dataKey="variacion" name="Variación" radius={[0, 6, 6, 0]} barSize={14}>
                    {p2Chart.map((entry) => (
                      <Cell key={entry.escuelaCompleta} fill={entry.variacion >= 0 ? COLORS.teal : COLORS.rose} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <div className="insight-stack">
            <div className="risk-grid">
              <div className="risk-card up">
                <div className="risk-card-head"><ArrowUpRight size={16} /> Mayor expansión</div>
                {pregunta2.expansion.slice(0, 4).map((e) => (
                  <div key={e.escuela} className="risk-row">
                    <span>{shortText(e.escuela, 26)}</span>
                    <strong>+{formatNumber(e.variacion)}</strong>
                  </div>
                ))}
              </div>
              <div className="risk-card down">
                <div className="risk-card-head"><ArrowDownRight size={16} /> Mayor contracción</div>
                {pregunta2.contraccion.slice(0, 4).map((e) => (
                  <div key={e.escuela} className="risk-row">
                    <span>{shortText(e.escuela, 26)}</span>
                    <strong>{formatNumber(e.variacion)}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="insight-card warning">
              <div className="insight-label"><AlertTriangle size={14} /> Señal de planificación</div>
              <p>Las escuelas con variación negativa sostenida y alta oferta requieren revisión de demanda real, capacidad docente y posible rediseño de cupos antes de 2027-1.</p>
            </div>
          </div>
        </div>
      </QuestionCard>

      <QuestionCard
        number={3}
        title="¿Cuál será la distribución óptima de vacantes entre modalidades regulares, especiales y de inclusión para 2027-1?"
        description="Compara la participación actual de modalidades regulares (EBR/EBA), especiales (Centro Preuniversitario, Primeros Puestos) y de inclusión/otras. A partir de las tasas de variación promedio observadas, se proyecta la evolución de la participación para detectar si las modalidades especiales alcanzarán un mayor peso y cómo equilibrar equidad, meritocracia y eficiencia de ocupación."
        objective="Diseñar una política de admisión basada en evidencia que balancee acceso, calidad y ocupación efectiva de vacantes."
      >
        <div className="question-grid">
          <ChartCard title="Proyección de participación por tipo de modalidad" subtitle="Participación porcentual estimada sobre el total de vacantes">
            <div className="chart-h-320">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={pregunta3.proyeccion} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
                  <CartesianGrid stroke={COLORS.grid} strokeDasharray="4 4" vertical={false} />
                  <XAxis dataKey="periodo" tick={{ fill: '#5b6b80', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#5b6b80', fontSize: 12 }} axisLine={false} tickLine={false} domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                  <Tooltip formatter={(value, name) => [`${formatDecimal(value, 1)}%`, name]} />
                  <Legend />
                  <Line type="monotone" dataKey="regulares" name="Regulares" stroke={COLORS.navy} strokeWidth={3} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="especiales" name="Especiales" stroke={COLORS.teal} strokeWidth={3} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="otras" name="Inclusión/Otras" stroke={COLORS.amber} strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>

          <div className="insight-stack">
            <div className="table-wrap compact">
              <table className="data-table">
                <thead>
                  <tr><th>Tipo</th><th>Ofertadas</th><th>Participación</th><th>Var. prom.</th></tr>
                </thead>
                <tbody>
                  {p3TipoChart.map((t) => (
                    <tr key={t.tipo}>
                      <td><strong>{t.tipo}</strong></td>
                      <td>{formatNumber(t.ofertadas)}</td>
                      <td>{formatPercent(t.share, 1)}</td>
                      <td className={t.avgVariacion >= 0 ? 'positive' : 'negative'}>{formatSigned(t.avgVariacion, 2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="insight-card">
              <div className="insight-label"><Building2 size={14} /> Recomendación</div>
              <p>Mantener una base regular sólida, pero reservar crecimiento controlado para modalidades especiales e inclusión, condicionado a tasas históricas de ocupación y capacidad operativa por escuela.</p>
            </div>
          </div>
        </div>
      </QuestionCard>
    </div>
  )
}
