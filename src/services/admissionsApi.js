import {
  MOCK_ADMISSION_ROWS,
  MOCK_APPLICANTS,
  PERIODS,
  aggregateDashboard,
  filterApplicants,
} from '../data/admissionsData'

const USE_MOCK = String(import.meta.env.VITE_USE_MOCK ?? 'true').toLowerCase() !== 'false'
const TABLE = import.meta.env.VITE_DATABRICKS_TABLE || 'main.admissions.gold_admissions_summary'
const APPLICANTS_TABLE = import.meta.env.VITE_DATABRICKS_APPLICANTS_TABLE || 'main.admissions.gold_applicants'

export const isMockMode = USE_MOCK
export const dataSourceLabel = USE_MOCK ? 'Datos de demostración' : 'Databricks · Gold'
export const dashboardTableLabel = USE_MOCK ? 'demo.admissions.gold_admissions_summary' : TABLE
export const applicantsTableLabel = USE_MOCK ? 'demo.admissions.gold_applicants' : APPLICANTS_TABLE

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function mapRows(response) {
  const columns = response?.columns ?? []
  const rows = response?.rows ?? []

  return rows.map((row) => {
    const record = {}
    columns.forEach((column, index) => {
      const key = String(column).toLowerCase()
      record[key] = row[index]
    })
    return record
  })
}

function pick(record, ...keys) {
  for (const key of keys) {
    const value = record[key]
    if (value !== undefined && value !== null) return value
  }
  return undefined
}

function toNumber(value) {
  const number = Number(value)
  return Number.isFinite(number) ? number : 0
}

function normalizeAdmissionRow(record) {
  return {
    period: String(pick(record, 'period', 'periodo') ?? ''),
    career: String(pick(record, 'career', 'carrera') ?? ''),
    region: String(pick(record, 'region', 'región', 'departamento') ?? ''),
    campaign: String(pick(record, 'campaign', 'campaña', 'campana') ?? ''),
    applicants: toNumber(pick(record, 'applicants', 'postulantes')),
    admitted: toNumber(pick(record, 'admitted', 'admitidos')),
    views: toNumber(pick(record, 'views', 'vistas')),
    leads: toNumber(pick(record, 'leads', 'prospectos')),
  }
}

function normalizeApplicantRow(record, index) {
  const appliedAt = String(pick(record, 'applied_at', 'fecha_postulacion', 'fecha') ?? '')
  const date = appliedAt
    ? appliedAt.slice(0, 10).split('-').reverse().join('/')
    : ''

  return {
    id: String(pick(record, 'id', 'applicant_id', 'codigo') ?? `ADM-${index + 1}`),
    name: String(pick(record, 'full_name', 'name', 'nombre', 'postulante') ?? 'Sin nombre'),
    career: String(pick(record, 'career', 'carrera') ?? ''),
    region: String(pick(record, 'region', 'región', 'departamento') ?? ''),
    campaign: String(pick(record, 'campaign', 'campaña', 'campana') ?? ''),
    score: toNumber(pick(record, 'score', 'puntaje')),
    status: String(pick(record, 'status', 'estado') ?? 'En revisión'),
    date,
    applied_at: appliedAt,
  }
}

async function queryDatabricks(statement, signal) {
  const response = await fetch('/api/databricks/query', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ statement }),
    signal,
  })

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload.error || `Databricks respondió con HTTP ${response.status}.`)
  }

  return response.json()
}

export async function getDashboardData(filters = {}, options = {}) {
  const { signal, forceMock = false } = options

  if (USE_MOCK || forceMock) {
    await sleep(140)
    return {
      ...aggregateDashboard(filters, MOCK_ADMISSION_ROWS),
      source: 'mock',
      sourceLabel: 'Datos de demostración',
    }
  }

  try {
    const periods = PERIODS.map((period) => `'${period.id}'`).join(', ')
    const statement = `
      SELECT period, career, region, campaign, applicants, admitted,
             campaign_views AS views, campaign_leads AS leads
      FROM ${TABLE}
      WHERE period IN (${periods})
      ORDER BY period, career, region, campaign
    `
    const response = await queryDatabricks(statement, signal)
    const rows = mapRows(response).map(normalizeAdmissionRow)

    if (!rows.length) {
      throw new Error('La consulta a Databricks no devolvió filas para los periodos configurados.')
    }

    return {
      ...aggregateDashboard(filters, rows),
      source: 'databricks',
      sourceLabel: 'Databricks · Gold',
    }
  } catch (error) {
    if (error.name === 'AbortError') throw error
    return {
      ...aggregateDashboard(filters, MOCK_ADMISSION_ROWS),
      source: 'mock',
      sourceLabel: 'Datos de demostración',
      warning: `No se pudo consultar Databricks (${error.message}). Se muestran datos de demostración.`,
    }
  }
}

export async function getApplicants(filters = {}, options = {}) {
  const { signal, forceMock = false } = options

  if (USE_MOCK || forceMock) {
    await sleep(120)
    return {
      applicants: filterApplicants(MOCK_APPLICANTS, filters),
      source: 'mock',
      sourceLabel: 'Datos de demostración',
    }
  }

  try {
    const statement = `
      SELECT id, full_name, career, region, campaign, score, status, applied_at
      FROM ${APPLICANTS_TABLE}
      ORDER BY applied_at DESC
      LIMIT 500
    `
    const response = await queryDatabricks(statement, signal)
    const applicants = mapRows(response).map(normalizeApplicantRow)

    return {
      applicants: filterApplicants(applicants, filters),
      source: 'databricks',
      sourceLabel: 'Databricks · Gold',
    }
  } catch (error) {
    if (error.name === 'AbortError') throw error
    return {
      applicants: filterApplicants(MOCK_APPLICANTS, filters),
      source: 'mock',
      sourceLabel: 'Datos de demostración',
      warning: `No se pudo consultar la tabla de postulantes (${error.message}). Se muestran datos de demostración.`,
    }
  }
}
