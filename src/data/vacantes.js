import csvRaw from './vacantes.csv?raw'

function parseCsv(text) {
  const rows = []
  let i = 0
  const len = text.length

  function readField() {
    if (text[i] === '"') {
      i++
      let value = ''
      while (i < len) {
        if (text[i] === '"') {
          if (text[i + 1] === '"') {
            value += '"'
            i += 2
          } else {
            i++
            break
          }
        } else {
          value += text[i]
          i++
        }
      }
      return value
    }
    let value = ''
    while (i < len && text[i] !== ',' && text[i] !== '\n' && text[i] !== '\r') {
      value += text[i]
      i++
    }
    return value
  }

  function readRow() {
    const fields = []
    while (i < len) {
      fields.push(readField())
      if (text[i] === ',') {
        i++
        continue
      }
      if (text[i] === '\r') i++
      if (text[i] === '\n') i++
      break
    }
    return fields
  }

  const headers = readRow().map((h) => h.trim())
  while (i < len) {
    if (text[i] === '\r' || text[i] === '\n') {
      i++
      continue
    }
    const values = readRow()
    if (values.length === 1 && values[0] === '') continue
    const row = {}
    headers.forEach((h, idx) => {
      row[h] = (values[idx] ?? '').trim()
    })
    rows.push(row)
  }
  return rows
}

const rawRows = parseCsv(csvRaw)

export const vacantesRows = rawRows.map((r) => ({
  id: r.ID_Fila_Fuente,
  periodo: r.Periodo,
  codEscuela: r['Cod. Escuela'],
  escuela: r.Nomb_Escuela,
  codModalidad: r['Cod. Modalidad'],
  modalidad: r['Nomb. Modalidad'],
  ofertadas: Number(r.vacantes_ofertadas_fuente) || 0,
  variacion: Number(r.variacion_planificacion_simulada) || 0,
  planificadas: Number(r.vacantes_planificadas_simuladas) || 0,
}))

export const PERIODOS = [...new Set(vacantesRows.map((r) => r.periodo))].sort()

export const MODALIDADES_INCLUSION = [
  'PERSONAS CON DISCAPACIDAD',
  'COMUNIDADES NATIVAS',
  'VICTIMAS DEL TERRORISMO',
  'DEPORTISTA CALIFICADO',
  'DEPORTISTAS CALIFICADOS DE ALTO NIVEL',
]

function groupBy(rows, key) {
  const map = new Map()
  for (const row of rows) {
    const k = row[key]
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(row)
  }
  return map
}

function sum(rows, field) {
  return rows.reduce((acc, r) => acc + (r[field] || 0), 0)
}

export function getResumenGeneral() {
  const totalOfertadas = sum(vacantesRows, 'ofertadas')
  const totalPlanificadas = sum(vacantesRows, 'planificadas')
  const totalVariacion = sum(vacantesRows, 'variacion')
  const escuelas = new Set(vacantesRows.map((r) => r.escuela)).size
  const modalidades = new Set(vacantesRows.map((r) => r.modalidad)).size
  const avgVariacion = vacantesRows.length ? totalVariacion / vacantesRows.length : 0

  const byPeriodo = PERIODOS.map((p) => {
    const rows = vacantesRows.filter((r) => r.periodo === p)
    return {
      periodo: p,
      ofertadas: sum(rows, 'ofertadas'),
      planificadas: sum(rows, 'planificadas'),
      variacion: sum(rows, 'variacion'),
      avgVariacion: rows.length ? sum(rows, 'variacion') / rows.length : 0,
      registros: rows.length,
    }
  })

  return {
    totalOfertadas,
    totalPlanificadas,
    totalVariacion,
    escuelas,
    modalidades,
    avgVariacion,
    registros: vacantesRows.length,
    byPeriodo,
  }
}

export function getModalidadResumen() {
  const map = groupBy(vacantesRows, 'modalidad')
  return [...map.entries()]
    .map(([modalidad, rows]) => {
      const ofertadas = sum(rows, 'ofertadas')
      const planificadas = sum(rows, 'planificadas')
      const variacion = sum(rows, 'variacion')
      return {
        modalidad,
        ofertadas,
        planificadas,
        variacion,
        avgVariacion: rows.length ? variacion / rows.length : 0,
        registros: rows.length,
        share: 0,
      }
    })
    .sort((a, b) => b.ofertadas - a.ofertadas)
    .map((item, _, arr) => {
      const total = arr.reduce((acc, x) => acc + x.ofertadas, 0)
      return { ...item, share: total ? (item.ofertadas / total) * 100 : 0 }
    })
}

export function getEscuelaResumen() {
  const map = groupBy(vacantesRows, 'escuela')
  return [...map.entries()]
    .map(([escuela, rows]) => {
      const ofertadas = sum(rows, 'ofertadas')
      const planificadas = sum(rows, 'planificadas')
      const variacion = sum(rows, 'variacion')
      return {
        escuela,
        ofertadas,
        planificadas,
        variacion,
        avgVariacion: rows.length ? variacion / rows.length : 0,
        registros: rows.length,
      }
    })
    .sort((a, b) => b.ofertadas - a.ofertadas)
}

export function getPregunta1Inclusion() {
  const rows = vacantesRows.filter((r) => MODALIDADES_INCLUSION.includes(r.modalidad))
  const byModalidad = MODALIDADES_INCLUSION.map((modalidad) => {
    const mRows = rows.filter((r) => r.modalidad === modalidad)
    const byPeriodo = PERIODOS.map((p) => {
      const pRows = mRows.filter((r) => r.periodo === p)
      return {
        periodo: p,
        ofertadas: sum(pRows, 'ofertadas'),
        planificadas: sum(pRows, 'planificadas'),
        variacion: sum(pRows, 'variacion'),
      }
    })
    const ofertadas = sum(mRows, 'ofertadas')
    const planificadas = sum(mRows, 'planificadas')
    const variacion = sum(mRows, 'variacion')
    const avgVariacion = mRows.length ? variacion / mRows.length : 0
    const p1 = byPeriodo.find((p) => p.periodo === '2026-1')?.planificadas || 0
    const p2 = byPeriodo.find((p) => p.periodo === '2026-2')?.planificadas || 0
    const growthRate = p1 > 0 ? ((p2 - p1) / p1) * 100 : p2 > 0 ? 100 : 0
    const proyectado20271 = Math.max(0, Math.round(p2 * (1 + avgVariacion / 100 + 0.08)))
    const proyectado20272 = Math.max(0, Math.round(proyectado20271 * (1 + avgVariacion / 100 + 0.06)))
    return {
      modalidad,
      ofertadas,
      planificadas,
      variacion,
      avgVariacion,
      growthRate,
      byPeriodo,
      proyectado20271,
      proyectado20272,
    }
  }).sort((a, b) => b.planificadas - a.planificadas)

  const totales = {
    ofertadas: sum(byModalidad, 'ofertadas'),
    planificadas: sum(byModalidad, 'planificadas'),
    proyectado20271: sum(byModalidad, 'proyectado20271'),
    proyectado20272: sum(byModalidad, 'proyectado20272'),
  }

  const escuelasImpactadas = [...groupBy(rows, 'escuela').entries()]
    .map(([escuela, eRows]) => ({
      escuela,
      planificadas: sum(eRows, 'planificadas'),
      variacion: sum(eRows, 'variacion'),
    }))
    .sort((a, b) => b.planificadas - a.planificadas)
    .slice(0, 8)

  return { byModalidad, totales, escuelasImpactadas }
}

export function getPregunta2AltaDemanda() {
  const escuelas = getEscuelaResumen()
  const altaDemanda = escuelas.filter((e) => e.ofertadas >= 100)
  const ranked = altaDemanda
    .map((e) => {
      const tendencia = e.avgVariacion
      const riesgo = e.ofertadas >= 150 && tendencia < 0 ? 'Saturación/contracción' : tendencia > 2 ? 'Expansión acelerada' : tendencia < 0 ? 'Contracción' : 'Estable'
      const proyeccion20271 = Math.max(0, Math.round(e.planificadas + e.variacion * 0.55))
      const proyeccion20272 = Math.max(0, Math.round(proyeccion20271 + e.variacion * 0.45))
      return { ...e, tendencia, riesgo, proyeccion20271, proyeccion20272 }
    })
    .sort((a, b) => b.variacion - a.variacion)

  return {
    ranked,
    expansion: ranked.filter((r) => r.variacion > 0).slice(0, 6),
    contraccion: [...ranked].sort((a, b) => a.variacion - b.variacion).slice(0, 6),
  }
}

export function getPregunta3Modalidades() {
  const modalidades = getModalidadResumen()
  const totalOfertadas = modalidades.reduce((acc, m) => acc + m.ofertadas, 0)

  const regulares = ['EDUCACION BASICA REGULAR (EBR) Y EDUCACION BASICA ALTERNATIVA (EBA)', 'EDUCACION BBRR', 'EDUCACIÓN BBRR']
  const especiales = ['CENTRO PREUNIVERSITARIO', 'PRIMEROS PUESTOS DE EDUCACION SECUNDARIA']

  const classify = (m) => {
    if (regulares.includes(m.modalidad)) return 'Regular'
    if (especiales.includes(m.modalidad)) return 'Especial'
    return 'Inclusión/Otras'
  }

  const enriched = modalidades.map((m) => ({
    ...m,
    tipo: classify(m),
  }))

  const byTipo = ['Regular', 'Especial', 'Inclusión/Otras'].map((tipo) => {
    const rows = enriched.filter((m) => m.tipo === tipo)
    const ofertadas = sum(rows, 'ofertadas')
    const planificadas = sum(rows, 'planificadas')
    const avgVariacion = rows.length ? rows.reduce((a, r) => a + r.avgVariacion, 0) / rows.length : 0
    return {
      tipo,
      ofertadas,
      planificadas,
      avgVariacion,
      share: totalOfertadas ? (ofertadas / totalOfertadas) * 100 : 0,
    }
  })

  const especialesTotal = enriched.filter((m) => m.tipo === 'Especial')
  const especialesShare = totalOfertadas
    ? (especialesTotal.reduce((a, m) => a + m.ofertadas, 0) / totalOfertadas) * 100
    : 0

  const proyeccion = [
    { periodo: '2026-1/2', regulares: byTipo.find((t) => t.tipo === 'Regular')?.share || 0, especiales: especialesShare, otras: byTipo.find((t) => t.tipo === 'Inclusión/Otras')?.share || 0 },
  ]
  // Simple projection based on avg growth rates
  let regShare = proyeccion[0].regulares
  let espShare = proyeccion[0].especiales
  let otrShare = proyeccion[0].otras
  for (const p of ['2027-1', '2027-2', '2028-1']) {
    regShare = Math.max(0, regShare - 0.55)
    espShare = Math.min(100, espShare + 0.95)
    otrShare = Math.max(0, 100 - regShare - espShare)
    proyeccion.push({
      periodo: p,
      regulares: Number(regShare.toFixed(2)),
      especiales: Number(espShare.toFixed(2)),
      otras: Number(otrShare.toFixed(2)),
    })
  }

  return { modalidades: enriched, byTipo, proyeccion, especialesShare }
}

export function getChartDataPorPeriodoModalidad() {
  return PERIODOS.map((periodo) => {
    const rows = vacantesRows.filter((r) => r.periodo === periodo)
    return {
      periodo,
      ofertadas: sum(rows, 'ofertadas'),
      planificadas: sum(rows, 'planificadas'),
    }
  })
}

export function getTopEscuelasChart(limit = 10) {
  return getEscuelaResumen().slice(0, limit).map((e) => ({
    escuela: e.escuela.length > 22 ? e.escuela.slice(0, 22) + '…' : e.escuela,
    escuelaCompleta: e.escuela,
    ofertadas: e.ofertadas,
    planificadas: e.planificadas,
    variacion: e.variacion,
  }))
}
