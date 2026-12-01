import { useMemo, useState } from 'react'
import { Download, Search } from 'lucide-react'
import { vacantesRows, PERIODOS } from '../data/vacantes'
import { formatNumber } from '../utils/format'

const MODALIDADES = [...new Set(vacantesRows.map((r) => r.modalidad))].sort()
const ESCUELAS = [...new Set(vacantesRows.map((r) => r.escuela))].sort()

export default function DatosPage() {
  const [search, setSearch] = useState('')
  const [periodo, setPeriodo] = useState('Todos')
  const [modalidad, setModalidad] = useState('Todas')

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    return vacantesRows.filter((r) => {
      const matchSearch = !q || `${r.escuela} ${r.modalidad} ${r.codEscuela} ${r.periodo}`.toLowerCase().includes(q)
      const matchPeriodo = periodo === 'Todos' || r.periodo === periodo
      const matchModalidad = modalidad === 'Todas' || r.modalidad === modalidad
      return matchSearch && matchPeriodo && matchModalidad
    })
  }, [search, periodo, modalidad])

  const totals = useMemo(() => ({
    ofertadas: filtered.reduce((a, r) => a + r.ofertadas, 0),
    planificadas: filtered.reduce((a, r) => a + r.planificadas, 0),
    variacion: filtered.reduce((a, r) => a + r.variacion, 0),
  }), [filtered])

  function exportCsv() {
    const header = ['Periodo', 'Cod. Escuela', 'Escuela', 'Cod. Modalidad', 'Modalidad', 'Vacantes ofertadas', 'Variación', 'Vacantes planificadas']
    const rows = filtered.map((r) => [r.periodo, r.codEscuela, r.escuela, r.codModalidad, r.modalidad, r.ofertadas, r.variacion, r.planificadas])
    const escape = (v) => `"${String(v ?? '').replaceAll('"', '""')}"`
    const csv = '\uFEFF' + [header, ...rows].map((row) => row.map(escape).join(';')).join('\r\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'vacantes-filtrado.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      <section className="page-head">
        <div className="page-head-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> DATOS FUENTE</div>
          <h1 className="page-title">Explorador de datos</h1>
          <p className="page-subtitle">
            Vista detallada del CSV <code>06_PLANIFICACION_VACANTES_ESCENARIO_SINTETICO.csv</code>. Filtra por periodo, modalidad o escuela.
          </p>
        </div>
        <div className="head-actions">
          <button className="btn-primary" onClick={exportCsv}><Download size={15} /> Exportar filtrado</button>
        </div>
      </section>

      <section className="kpi-grid kpi-grid-3">
        <article className="kpi-card"><div className="kpi-label">Registros</div><div className="kpi-value">{formatNumber(filtered.length)}</div></article>
        <article className="kpi-card"><div className="kpi-label">Vacantes ofertadas</div><div className="kpi-value">{formatNumber(totals.ofertadas)}</div></article>
        <article className="kpi-card"><div className="kpi-label">Vacantes planificadas</div><div className="kpi-value">{formatNumber(totals.planificadas)}</div></article>
      </section>

      <section className="panel">
        <div className="filters-row">
          <div className="field-wrap">
            <Search size={16} className="field-icon" />
            <input className="field with-icon" placeholder="Buscar escuela o modalidad..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="field" value={periodo} onChange={(e) => setPeriodo(e.target.value)}>
            <option>Todos</option>
            {PERIODOS.map((p) => <option key={p}>{p}</option>)}
          </select>
          <select className="field" value={modalidad} onChange={(e) => setModalidad(e.target.value)}>
            <option>Todas</option>
            {MODALIDADES.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Periodo</th><th>Escuela</th><th>Modalidad</th><th>Ofertadas</th><th>Variación</th><th>Planificadas</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 200).map((r) => (
                <tr key={r.id}>
                  <td>{r.periodo}</td>
                  <td title={r.escuela}>{r.escuela}</td>
                  <td title={r.modalidad}>{r.modalidad}</td>
                  <td>{formatNumber(r.ofertadas)}</td>
                  <td className={r.variacion >= 0 ? 'positive' : 'negative'}>{r.variacion > 0 ? `+${r.variacion}` : r.variacion}</td>
                  <td><strong>{formatNumber(r.planificadas)}</strong></td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan="6" className="empty-cell">No se encontraron registros.</td></tr>
              )}
            </tbody>
          </table>
        </div>
        {filtered.length > 200 ? <p className="table-note">Mostrando 200 de {formatNumber(filtered.length)} registros. Exporta CSV para ver todos.</p> : null}
      </section>
    </div>
  )
}
