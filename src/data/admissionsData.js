// ---------------------------------------------------------------------------
// Datos de demostración + utilidades de agregación.
// La misma estructura de columnas se espera desde la tabla Gold de Databricks:
// period, career, region, campaign, applicants, admitted, views, leads
// ---------------------------------------------------------------------------

export const PERIODS = [
  { id: '2026-09', label: 'Sep 2026', short: 'Sep' },
  { id: '2026-10', label: 'Oct 2026', short: 'Oct' },
  { id: '2026-11', label: 'Nov 2026', short: 'Nov' },
  { id: '2026-12', label: 'Dic 2026', short: 'Dic' },
]

export const CURRENT_PERIOD = '2026-11'

export const CAREERS = [
  'Administración',
  'Ingeniería de Sistemas',
  'Contabilidad',
  'Derecho',
  'Psicología',
]

export const REGIONS = [
  'La Libertad',
  'Lima',
  'Piura',
  'Lambayeque',
  'Áncash',
]

export const CAMPAIGNS = [
  'Feria vocacional',
  'Open Day',
  'Campaña digital',
  'Charlas escolares',
]

const CAREER_CONFIG = [
  { career: 'Administración', counts: [250, 280, 320, 290], admittedRate: 0.42 },
  { career: 'Ingeniería de Sistemas', counts: [220, 245, 280, 255], admittedRate: 0.45 },
  { career: 'Contabilidad', counts: [205, 225, 260, 235], admittedRate: 0.38 },
  { career: 'Derecho', counts: [175, 190, 220, 200], admittedRate: 0.32 },
  { career: 'Psicología', counts: [130, 140, 160, 140], admittedRate: 0.32 },
]

const REGION_CONFIG = [
  { region: 'La Libertad', weight: 0.33 },
  { region: 'Lima', weight: 0.25 },
  { region: 'Piura', weight: 0.16 },
  { region: 'Lambayeque', weight: 0.13 },
  { region: 'Áncash', weight: 0.13 },
]

const CAMPAIGN_CONFIG = {
  'Feria vocacional': { views: 72, leadRate: 0.26 },
  'Open Day': { views: 64, leadRate: 0.22 },
  'Campaña digital': { views: 88, leadRate: 0.28 },
  'Charlas escolares': { views: 56, leadRate: 0.19 },
}

// Reparte un total entero según una lista de pesos (método del mayor resto).
function allocate(total, weights) {
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0) || 1
  const raw = weights.map((weight) => (total * weight) / weightSum)
  const result = raw.map(Math.floor)
  let remaining = total - result.reduce((sum, value) => sum + value, 0)
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction)

  let cursor = 0
  while (remaining > 0) {
    result[order[cursor % order.length].index] += 1
    remaining -= 1
    cursor += 1
  }
  return result
}

function buildMockRows() {
  const rows = []

  PERIODS.forEach((period, periodIndex) => {
    CAREER_CONFIG.forEach((careerConfig, careerIndex) => {
      const applicants = careerConfig.counts[periodIndex]
      const admitted = Math.round(applicants * careerConfig.admittedRate)
      const applicantsByRegion = allocate(
        applicants,
        REGION_CONFIG.map((region) => region.weight),
      )
      const admittedByRegion = allocate(
        admitted,
        applicantsByRegion.map((value) => value || 0.0001),
      )

      REGION_CONFIG.forEach((regionConfig, regionIndex) => {
        const campaignIndex = (careerIndex * 2 + regionIndex + periodIndex) % CAMPAIGNS.length
        const campaign = CAMPAIGNS[campaignIndex]
        const campaignConfig = CAMPAIGN_CONFIG[campaign]
        const regionApplicants = applicantsByRegion[regionIndex]
        const variation = (careerIndex + regionIndex + periodIndex) % 5

        rows.push({
          period: period.id,
          career: careerConfig.career,
          region: regionConfig.region,
          campaign,
          applicants: regionApplicants,
          admitted: admittedByRegion[regionIndex],
          views: Math.round(regionApplicants * (campaignConfig.views + variation * 3)),
          leads: Math.round(regionApplicants * (campaignConfig.leadRate + variation * 0.01)),
        })
      })
    })
  })

  return rows
}

export const MOCK_ADMISSION_ROWS = buildMockRows()

// ---------------------------------------------------------------------------
// Utilidades de formato
// ---------------------------------------------------------------------------

export const formatNumber = (value) =>
  new Intl.NumberFormat('es-PE', { maximumFractionDigits: 0 }).format(Number(value) || 0)

export const formatCompact = (value) =>
  new Intl.NumberFormat('es-PE', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(Number(value) || 0)

export const formatPercent = (value, digits = 1) =>
  `${new Intl.NumberFormat('es-PE', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(value) || 0)}%`

export const formatSignedPercent = (value, digits = 1) => {
  const number = Number(value) || 0
  const sign = number > 0 ? '+' : ''
  return `${sign}${formatPercent(number, digits)}`
}

export const periodLabel = (periodId) =>
  PERIODS.find((period) => period.id === periodId)?.label ?? periodId

export const previousPeriod = (periodId) => {
  const index = PERIODS.findIndex((period) => period.id === periodId)
  return index > 0 ? PERIODS[index - 1].id : null
}

// ---------------------------------------------------------------------------
// Agregaciones del dashboard
// ---------------------------------------------------------------------------

function groupSum(rows, key, fields) {
  const map = new Map()

  rows.forEach((row) => {
    const groupKey = row[key]
    if (!groupKey) return
    if (!map.has(groupKey)) {
      const initial = { [key]: groupKey }
      fields.forEach((field) => { initial[field] = 0 })
      map.set(groupKey, initial)
    }
    const target = map.get(groupKey)
    fields.forEach((field) => { target[field] += Number(row[field]) || 0 })
  })

  return [...map.values()]
}

function sumRows(rows, field) {
  return rows.reduce((sum, row) => sum + (Number(row[field]) || 0), 0)
}

function rowsForPeriod(rows, period, filters = {}) {
  return rows.filter((row) => (
    row.period === period &&
    (!filters.career || row.career === filters.career) &&
    (!filters.region || row.region === filters.region) &&
    (!filters.campaign || row.campaign === filters.campaign)
  ))
}

function summarize(rows) {
  const applicants = sumRows(rows, 'applicants')
  const admitted = sumRows(rows, 'admitted')
  const views = sumRows(rows, 'views')
  const leads = sumRows(rows, 'leads')

  return {
    applicants,
    admitted,
    views,
    leads,
    rate: applicants > 0 ? (admitted / applicants) * 100 : 0,
  }
}

export function aggregateDashboard(filters = {}, sourceRows = MOCK_ADMISSION_ROWS) {
  const period = filters.period || CURRENT_PERIOD
  const previous = previousPeriod(period)
  const rows = rowsForPeriod(sourceRows, period, filters)
  const previousRows = previous ? rowsForPeriod(sourceRows, previous, filters) : []
  const totals = summarize(rows)
  const previousTotals = summarize(previousRows)

  const byCareer = groupSum(rows, 'career', ['applicants', 'admitted', 'views', 'leads'])
    .sort((a, b) => b.applicants - a.applicants)
  const byRegion = groupSum(rows, 'region', ['applicants', 'admitted', 'views', 'leads'])
    .sort((a, b) => b.applicants - a.applicants)
  const byCampaign = groupSum(rows, 'campaign', ['applicants', 'admitted', 'views', 'leads'])
    .sort((a, b) => b.views - a.views)

  // Series sin el filtro de su propia dimensión: permiten resaltar la selección
  // sin ocultar el resto de categorías del gráfico.
  const rowsForCareerChart = rowsForPeriod(sourceRows, period, {
    region: filters.region,
    campaign: filters.campaign,
  })
  const rowsForRegionChart = rowsForPeriod(sourceRows, period, {
    career: filters.career,
    campaign: filters.campaign,
  })
  const rowsForCampaignChart = rowsForPeriod(sourceRows, period, {
    career: filters.career,
    region: filters.region,
  })

  const byCareerAll = groupSum(rowsForCareerChart, 'career', ['applicants', 'admitted', 'views', 'leads'])
    .sort((a, b) => b.applicants - a.applicants)
  const byRegionAll = groupSum(rowsForRegionChart, 'region', ['applicants', 'admitted', 'views', 'leads'])
    .sort((a, b) => b.applicants - a.applicants)
  const byCampaignAll = groupSum(rowsForCampaignChart, 'campaign', ['applicants', 'admitted', 'views', 'leads'])
    .sort((a, b) => b.views - a.views)

  const trend = PERIODS.map((periodItem) => {
    const periodRows = rowsForPeriod(sourceRows, periodItem.id, filters)
    const summary = summarize(periodRows)
    return {
      id: periodItem.id,
      label: periodItem.short,
      applicants: summary.applicants,
      admitted: summary.admitted,
      rate: summary.rate,
    }
  })

  const growth = previousTotals.applicants > 0
    ? ((totals.applicants - previousTotals.applicants) / previousTotals.applicants) * 100
    : 0
  const admittedGrowth = previousTotals.admitted > 0
    ? ((totals.admitted - previousTotals.admitted) / previousTotals.admitted) * 100
    : 0

  return {
    period,
    periodLabel: periodLabel(period),
    filters,
    totals,
    previousTotals,
    growth,
    admittedGrowth,
    byCareer,
    byRegion,
    byCampaign,
    byCareerAll,
    byRegionAll,
    byCampaignAll,
    trend,
    topCareer: byCareer[0] ?? null,
    topRegion: byRegion[0] ?? null,
    topCampaign: byCampaign[0] ?? null,
    hasPreviousPeriod: Boolean(previous),
  }
}

// ---------------------------------------------------------------------------
// Postulantes (tabla de la página de reportes)
// ---------------------------------------------------------------------------

const FIRST_NAMES = [
  'María', 'Carlos', 'Lucía', 'Diego', 'Ana', 'José', 'Camila', 'Renzo',
  'Valeria', 'Miguel', 'Fernanda', 'Álvaro', 'Sofía', 'Jorge', 'Daniela',
  'Piero', 'Ariana', 'Sebastián', 'Ximena', 'Rodrigo', 'Natalia', 'Andrés',
  'Paola', 'Bruno',
]

const LAST_NAMES = [
  'Torres', 'Mendoza', 'Ramos', 'Flores', 'Castillo', 'Paredes', 'Vargas',
  'Rojas', 'Chávez', 'Salazar', 'Quispe', 'Cruz', 'Gutiérrez', 'Herrera',
  'Morales', 'Ortiz', 'Silva', 'Reyes', 'Cáceres', 'León',
]

const STATUSES = ['Admitido', 'En revisión', 'No admitido']

const STATUS_WEIGHTS = [0.5, 0.3, 0.2]

function buildApplicants() {
  return Array.from({ length: 24 }, (_, index) => {
    const career = CAREERS[index % CAREERS.length]
    const region = REGIONS[(index * 2 + 1) % REGIONS.length]
    const campaign = CAMPAIGNS[(index * 3 + 2) % CAMPAIGNS.length]
    const statusRoll = (index * 7) % 10
    const status = statusRoll < STATUS_WEIGHTS[0] * 10
      ? STATUSES[0]
      : statusRoll < (STATUS_WEIGHTS[0] + STATUS_WEIGHTS[1]) * 10
        ? STATUSES[1]
        : STATUSES[2]
    const score = 68 + ((index * 7) % 32)
    const day = String(3 + ((index * 5) % 25)).padStart(2, '0')

    return {
      id: `ADM-2026-${String(index + 1).padStart(4, '0')}`,
      name: `${FIRST_NAMES[index % FIRST_NAMES.length]} ${LAST_NAMES[(index * 3) % LAST_NAMES.length]}`,
      career,
      region,
      campaign,
      score,
      status,
      date: `${day}/11/2026`,
      applied_at: `2026-11-${day}`,
    }
  })
}

export const MOCK_APPLICANTS = buildApplicants()

export function filterApplicants(applicants, filters = {}) {
  const query = (filters.search || '').toLowerCase().trim()

  return applicants.filter((applicant) => {
    const matchesSearch = !query || (
      `${applicant.id} ${applicant.name} ${applicant.career} ${applicant.region}`
        .toLowerCase()
        .includes(query)
    )
    const matchesCareer = !filters.career || applicant.career === filters.career
    const matchesRegion = !filters.region || applicant.region === filters.region
    const matchesStatus = !filters.status || filters.status === 'Todos' || applicant.status === filters.status
    return matchesSearch && matchesCareer && matchesRegion && matchesStatus
  })
}

export function summarizeApplicants(applicants) {
  const total = applicants.length
  const admitted = applicants.filter((applicant) => applicant.status === 'Admitido').length
  const review = applicants.filter((applicant) => applicant.status === 'En revisión').length
  const rejected = applicants.filter((applicant) => applicant.status === 'No admitido').length
  const averageScore = total
    ? applicants.reduce((sum, applicant) => sum + applicant.score, 0) / total
    : 0

  return {
    total,
    admitted,
    review,
    rejected,
    averageScore,
    rate: total ? (admitted / total) * 100 : 0,
  }
}

// ---------------------------------------------------------------------------
// Respuestas simuladas de Genie (modo demostración)
// ---------------------------------------------------------------------------

const MOCK_TABLE = 'main.admissions.gold_admissions_summary'

function share(value, total) {
  return total > 0 ? (value / total) * 100 : 0
}

export function buildGenieAnswer(question, data) {
  const normalized = (question || '').toLowerCase()
  const totals = data?.totals ?? summarize(MOCK_ADMISSION_ROWS)
  const byCareer = data?.byCareer ?? []
  const byRegion = data?.byRegion ?? []
  const byCampaign = data?.byCampaign ?? []
  const label = data?.periodLabel ?? 'el periodo actual'

  if (/(carrera|demanda|programa)/.test(normalized)) {
    const list = byCareer
      .slice(0, 5)
      .map((item, index) => `${index + 1}. ${item.career}: ${formatNumber(item.applicants)} postulantes`)
      .join('\n')

    return {
      answer: `En ${label}, la carrera con mayor demanda es ${data?.topCareer?.career ?? 'Administración'} con ${formatNumber(data?.topCareer?.applicants ?? 0)} postulantes (${formatPercent(share(data?.topCareer?.applicants ?? 0, totals.applicants))} del total).\n\nRanking:\n${list}`,
      sql: `SELECT career,\n       SUM(applicants) AS postulantes\nFROM ${MOCK_TABLE}\nWHERE period = '${data?.period ?? CURRENT_PERIOD}'\nGROUP BY career\nORDER BY postulantes DESC;`,
      kind: 'careers',
    }
  }

  if (/(regi[oó]n|d[oó]nde|vienen|procedencia|origen)/.test(normalized)) {
    const list = byRegion
      .slice(0, 5)
      .map((item, index) => `${index + 1}. ${item.region}: ${formatNumber(item.applicants)} postulantes`)
      .join('\n')

    return {
      answer: `La región con mayor procedencia es ${data?.topRegion?.region ?? 'La Libertad'} con ${formatNumber(data?.topRegion?.applicants ?? 0)} postulantes (${formatPercent(share(data?.topRegion?.applicants ?? 0, totals.applicants))} del total).\n\nDistribución:\n${list}`,
      sql: `SELECT region,\n       SUM(applicants) AS postulantes\nFROM ${MOCK_TABLE}\nWHERE period = '${data?.period ?? CURRENT_PERIOD}'\nGROUP BY region\nORDER BY postulantes DESC;`,
      kind: 'regions',
    }
  }

  if (/(campa[ñn]a|inter[eé]s|vistas|leads)/.test(normalized)) {
    const list = byCampaign
      .slice(0, 4)
      .map((item) => `${item.campaign}: ${formatCompact(item.views)} vistas y ${formatNumber(item.leads)} leads`)
      .join('\n')

    return {
      answer: `La campaña con mayor interés es ${data?.topCampaign?.campaign ?? 'Feria vocacional'} con ${formatCompact(data?.topCampaign?.views ?? 0)} vistas y ${formatNumber(data?.topCampaign?.leads ?? 0)} leads.\n\nRanking de campañas:\n${list}`,
      sql: `SELECT campaign,\n       SUM(views) AS vistas,\n       SUM(leads) AS leads\nFROM ${MOCK_TABLE}\nWHERE period = '${data?.period ?? CURRENT_PERIOD}'\nGROUP BY campaign\nORDER BY vistas DESC;`,
      kind: 'campaigns',
    }
  }

  if (/(tasa|admitid|admis[ií]on|admis[ií]ón|porcentaje)/.test(normalized)) {
    return {
      answer: `En ${label} se registraron ${formatNumber(totals.applicants)} postulantes y ${formatNumber(totals.admitted)} admitidos. La tasa de admisión es ${formatPercent(totals.rate)}.\n\n${data?.hasPreviousPeriod ? `Frente al periodo anterior, los postulantes crecieron ${formatSignedPercent(data?.growth ?? 0)}.` : ''}`,
      sql: `SELECT period,\n       SUM(applicants) AS postulantes,\n       SUM(admitted) AS admitidos,\n       ROUND(SUM(admitted) / SUM(applicants) * 100, 1) AS tasa\nFROM ${MOCK_TABLE}\nWHERE period = '${data?.period ?? CURRENT_PERIOD}'\nGROUP BY period;`,
      kind: 'rate',
    }
  }

  if (/(crecimiento|pr[oó]ximo|proyecci[oó]n|tendencia|periodo)/.test(normalized)) {
    const trendList = (data?.trend ?? [])
      .map((item) => `${item.label}: ${formatNumber(item.applicants)}`)
      .join(' · ')

    return {
      answer: `El crecimiento de postulantes en ${label} es ${formatSignedPercent(data?.growth ?? 0)} frente al periodo anterior. La serie reciente es: ${trendList}.\n\nPara el próximo periodo, el equipo de admisión debería reforzar las campañas con mayor conversión y las carreras con mayor demanda.`,
      sql: `SELECT period,\n       SUM(applicants) AS postulantes\nFROM ${MOCK_TABLE}\nGROUP BY period\nORDER BY period;`,
      kind: 'growth',
    }
  }

  return {
    answer: `Resumen de ${label}: ${formatNumber(totals.applicants)} postulantes, ${formatNumber(totals.admitted)} admitidos y una tasa de admisión de ${formatPercent(totals.rate)}. La carrera líder es ${data?.topCareer?.career ?? 'Administración'}, la región principal es ${data?.topRegion?.region ?? 'La Libertad'} y la campaña con más interés es ${data?.topCampaign?.campaign ?? 'Feria vocacional'}.`,
    sql: `SELECT period,\n       SUM(applicants) AS postulantes,\n       SUM(admitted) AS admitidos\nFROM ${MOCK_TABLE}\nWHERE period = '${data?.period ?? CURRENT_PERIOD}'\nGROUP BY period;`,
    kind: 'summary',
  }
}
