import { useEffect, useMemo, useState } from 'react'
import {
  CheckCircle2,
  Clock,
  Database,
  Download,
  Filter,
  RefreshCw,
  Search,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import KpiCard from '../components/KpiCard'
import StatusPill from '../components/StatusPill'
import {
  CAREERS,
  REGIONS,
  filterApplicants,
  formatNumber,
  formatPercent,
  summarizeApplicants,
} from '../data/admissionsData'
import { getApplicants } from '../services/admissionsApi'

const INITIAL_FILTERS = {
  search: '',
  career: '',
  region: '',
  status: 'Todos',
}

export default function PostulantesPage() {
  const [applicants, setApplicants] = useState([])
  const [filters, setFilters] = useState(INITIAL_FILTERS)
  const [loading, setLoading] = useState(true)
  const [refreshKey, setRefreshKey] = useState(0)
  const [warning, setWarning] = useState('')
  const [sourceLabel, setSourceLabel] = useState('Datos de demostración')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)

    getApplicants({}, { signal: controller.signal })
      .then((result) => {
        setApplicants(result.applicants)
        setSourceLabel(result.sourceLabel)
        setWarning(result.warning || '')
        setLoading(false)
      })
      .catch((error) => {
        if (error.name === 'AbortError') return
        setLoading(false)
      })

    return () => controller.abort()
  }, [refreshKey])

  const filteredApplicants = useMemo(
    () => filterApplicants(applicants, filters),
    [applicants, filters],
  )
  const summary = useMemo(
    () => summarizeApplicants(filteredApplicants),
    [filteredApplicants],
  )

  function updateFilter(key, value) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  function clearFilters() {
    setFilters(INITIAL_FILTERS)
  }

  function exportCsv() {
    const columns = ['Código', 'Postulante', 'Carrera', 'Región', 'Campaña', 'Puntaje', 'Estado', 'Fecha']
    const rows = filteredApplicants.map((applicant) => [
      applicant.id,
      applicant.name,
      applicant.career,
      applicant.region,
      applicant.campaign,
      applicant.score,
      applicant.status,
      applicant.date,
    ])
    const escapeCell = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`
    const csv = `\uFEFF${[columns, ...rows].map((row) => row.map(escapeCell).join(';')).join('\r\n')}`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'postulantes-admision.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const activeFilters = [
    filters.search,
    filters.career,
    filters.region,
    filters.status !== 'Todos' ? filters.status : '',
  ].filter(Boolean).length

  return (
    <div className="space-y-6 postulantes-page">
      <section className="page-head">
        <div className="page-head-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> EXPEDIENTES</div>
          <h1 className="page-title">Postulantes</h1>
          <p className="page-subtitle">
            Explora, filtra y exporta los expedientes de admisión de la institución.
          </p>
        </div>

        <div className="head-actions">
          <div className="source-pill">
            <Database size={14} />
            <span>{sourceLabel}</span>
          </div>
          <button
            className="icon-button"
            onClick={() => setRefreshKey((key) => key + 1)}
            title="Actualizar datos"
            aria-label="Actualizar datos"
          >
            <RefreshCw size={16} className={loading ? 'spin' : ''} />
          </button>
          <button className="btn-primary" onClick={exportCsv} disabled={!filteredApplicants.length}>
            <Download size={15} /> Exportar CSV
          </button>
        </div>
      </section>

      {warning ? (
        <div className="connection-warning">
          <Database size={15} />
          <span>{warning}</span>
        </div>
      ) : null}

      <section className="kpi-grid">
        <KpiCard
          label="Postulantes filtrados"
          value={formatNumber(summary.total)}
          badge={activeFilters ? 'Resultado de filtros' : 'Total del periodo'}
          icon={Users}
        />
        <KpiCard
          label="Admitidos"
          value={formatNumber(summary.admitted)}
          badge={`Tasa ${formatPercent(summary.rate)}`}
          icon={CheckCircle2}
          accent="navy"
        />
        <KpiCard
          label="En revisión"
          value={formatNumber(summary.review)}
          badge="Pendientes de evaluación"
          icon={Clock}
        />
        <KpiCard
          label="Puntaje promedio"
          value={summary.averageScore.toFixed(1)}
          badge="Escala de 0 a 100"
          icon={Trophy}
          accent="navy"
        />
      </section>

      <section className="panel filters-panel">
        <div className="filters-grid">
          <div className="search-field">
            <Search size={16} />
            <input
              className="field"
              placeholder="Buscar por código, nombre, carrera o región..."
              value={filters.search}
              onChange={(event) => updateFilter('search', event.target.value)}
              aria-label="Buscar postulantes"
            />
          </div>

          <label className="select-field">
            <Filter size={14} />
            <select
              value={filters.career}
              onChange={(event) => updateFilter('career', event.target.value)}
              aria-label="Filtrar por carrera"
            >
              <option value="">Todas las carreras</option>
              {CAREERS.map((career) => <option key={career} value={career}>{career}</option>)}
            </select>
          </label>

          <label className="select-field">
            <select
              value={filters.region}
              onChange={(event) => updateFilter('region', event.target.value)}
              aria-label="Filtrar por región"
            >
              <option value="">Todas las regiones</option>
              {REGIONS.map((region) => <option key={region} value={region}>{region}</option>)}
            </select>
          </label>

          <label className="select-field">
            <select
              value={filters.status}
              onChange={(event) => updateFilter('status', event.target.value)}
              aria-label="Filtrar por estado"
            >
              <option value="Todos">Todos los estados</option>
              <option value="Admitido">Admitido</option>
              <option value="En revisión">En revisión</option>
              <option value="No admitido">No admitido</option>
            </select>
          </label>

          {activeFilters ? (
            <button className="filter-clear inline" onClick={clearFilters}>
              <X size={13} /> Limpiar
            </button>
          ) : null}
        </div>
      </section>

      <section className="panel table-panel">
        <div className="panel-head compact">
          <div>
            <h2 className="panel-title">Detalle de postulantes</h2>
            <p className="panel-subtitle">
              {formatNumber(filteredApplicants.length)} expedientes · {sourceLabel}
            </p>
          </div>
          <div className="table-legend">
            <span><i className="legend-dot success" /> Admitido</span>
            <span><i className="legend-dot warning" /> En revisión</span>
            <span><i className="legend-dot danger" /> No admitido</span>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Postulante</th>
                <th>Carrera</th>
                <th>Región</th>
                <th>Campaña</th>
                <th>Puntaje</th>
                <th>Estado</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {filteredApplicants.map((applicant) => (
                <tr key={applicant.id}>
                  <td>{applicant.id}</td>
                  <td>{applicant.name}</td>
                  <td>{applicant.career}</td>
                  <td>{applicant.region}</td>
                  <td>{applicant.campaign}</td>
                  <td><span className="score-badge">{applicant.score}</span></td>
                  <td><StatusPill status={applicant.status} /></td>
                  <td>{applicant.date}</td>
                </tr>
              ))}
              {!loading && filteredApplicants.length === 0 ? (
                <tr>
                  <td colSpan="8" className="empty-cell">
                    No se encontraron postulantes con los filtros aplicados.
                  </td>
                </tr>
              ) : null}
              {loading && filteredApplicants.length === 0 ? (
                <tr>
                  <td colSpan="8" className="empty-cell">
                    <span className="inline-loader" /> Consultando postulantes...
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
