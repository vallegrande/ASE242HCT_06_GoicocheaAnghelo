// ---------------------------------------------------------------------------
// Servidor mínimo (sin dependencias) para hacer de proxy seguro entre la app
// React y las APIs de Databricks (SQL Statement Execution + Genie).
//
//   npm run server      -> http://localhost:8787
//
// Variables de entorno en .env (ver .env.example):
//   DATABRICKS_HOST, DATABRICKS_TOKEN, DATABRICKS_WAREHOUSE_ID,
//   GENIE_SPACE_ID, PORT
// ---------------------------------------------------------------------------

import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.resolve(__dirname, '..')
const DIST_DIR = path.join(PROJECT_ROOT, 'dist')
const MAX_BODY_BYTES = 512 * 1024

// Carga .env sin dependencias externas.
function loadEnvFile() {
  const envPath = path.join(PROJECT_ROOT, '.env')
  if (!fs.existsSync(envPath)) return

  const content = fs.readFileSync(envPath, 'utf8')
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue

    const separator = line.indexOf('=')
    if (separator === -1) continue

    const key = line.slice(0, separator).trim()
    let value = line.slice(separator + 1).trim()
    if (!key) continue

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }

    if (!(key in process.env)) process.env[key] = value
  }
}

loadEnvFile()

const PORT = Number(process.env.PORT || 8787)
const HOST = normalizeHost(process.env.DATABRICKS_HOST || '')
const TOKEN = process.env.DATABRICKS_TOKEN || ''
const WAREHOUSE_ID = process.env.DATABRICKS_WAREHOUSE_ID || ''
const GENIE_SPACE_ID = process.env.GENIE_SPACE_ID || ''
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*'

const databricksConfigured = Boolean(HOST && TOKEN && WAREHOUSE_ID)
const genieConfigured = Boolean(HOST && TOKEN && GENIE_SPACE_ID)

function normalizeHost(host) {
  const clean = host.trim().replace(/\/+$/, '')
  if (!clean) return ''
  return clean.startsWith('http://') || clean.startsWith('https://') ? clean : `https://${clean}`
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', CORS_ORIGIN)
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
  })
  res.end(body)
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks = []

    req.on('data', (chunk) => {
      size += chunk.length
      if (size > MAX_BODY_BYTES) {
        reject(new Error('La solicitud es demasiado grande.'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (!chunks.length) return resolve({})
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
      } catch {
        reject(new Error('El cuerpo de la solicitud no es JSON válido.'))
      }
    })
    req.on('error', reject)
  })
}

async function databricksFetch(pathname, options = {}) {
  if (!databricksConfigured) {
    throw new Error('Databricks no está configurado. Revisa DATABRICKS_HOST, DATABRICKS_TOKEN y DATABRICKS_WAREHOUSE_ID.')
  }

  const response = await fetch(`${HOST}${pathname}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })

  const text = await response.text()
  let payload = {}
  try {
    payload = text ? JSON.parse(text) : {}
  } catch {
    payload = { raw: text }
  }

  if (!response.ok) {
    const message = payload?.message || payload?.error?.message || payload?.raw || `HTTP ${response.status}`
    throw new Error(`Databricks: ${message}`)
  }

  return payload
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function executeStatement(statement) {
  const sql = String(statement || '').trim()
  if (!sql) throw new Error('La sentencia SQL está vacía.')
  if (!/^(select|with)\b/i.test(sql)) {
    throw new Error('Solo se permiten consultas SELECT o WITH.')
  }

  const body = {
    warehouse_id: WAREHOUSE_ID,
    statement: sql,
    wait_timeout: '50s',
    on_wait_timeout: 'CONTINUE',
    disposition: 'INLINE',
    format: 'JSON_ARRAY',
  }

  let payload = await databricksFetch('/api/2.0/sql/statements', {
    method: 'POST',
    body: JSON.stringify(body),
  })

  const statementId = payload.statement_id
  let state = payload?.status?.state

  const startedAt = Date.now()
  while (state === 'PENDING' || state === 'RUNNING') {
    if (Date.now() - startedAt > 60_000) {
      throw new Error('La consulta SQL excedió el tiempo de espera (60 s).')
    }
    await sleep(1000)
    payload = await databricksFetch(`/api/2.0/sql/statements/${encodeURIComponent(statementId)}`)
    state = payload?.status?.state
  }

  if (state !== 'SUCCEEDED') {
    const message = payload?.status?.error?.message || `La consulta terminó con estado ${state || 'desconocido'}.`
    throw new Error(message)
  }

  const columns = payload?.manifest?.schema?.columns?.map((column) => column.name) || []
  const rows = payload?.result?.data_array || []

  return {
    statementId,
    state,
    columns,
    rows,
    rowCount: payload?.manifest?.total_row_count ?? rows.length,
  }
}

function extractGenieContent(message) {
  const attachments = Array.isArray(message?.attachments) ? message.attachments : []
  const texts = []
  let sql = ''
  let suggestedQuestions = []

  for (const attachment of attachments) {
    if (attachment?.text?.content) texts.push(attachment.text.content)
    if (!sql && attachment?.query?.query) sql = attachment.query.query
    if (Array.isArray(attachment?.suggested_questions?.questions)) {
      suggestedQuestions = attachment.suggested_questions.questions
    }
  }

  if (!texts.length && message?.content) texts.push(String(message.content))

  return {
    answer: texts.join('\n\n').trim() || 'Genie no devolvió una respuesta de texto.',
    sql,
    suggestedQuestions,
  }
}

async function askGenie(question) {
  if (!genieConfigured) {
    throw new Error('Genie no está configurado. Revisa DATABRICKS_HOST, DATABRICKS_TOKEN y GENIE_SPACE_ID.')
  }

  const text = String(question || '').trim()
  if (!text) throw new Error('La pregunta está vacía.')

  const base = `/api/2.0/genie/spaces/${encodeURIComponent(GENIE_SPACE_ID)}`
  const started = await databricksFetch(`${base}/start-conversation`, {
    method: 'POST',
    body: JSON.stringify({ content: text }),
  })

  const conversationId = started.conversation_id
  const messageId = started.message_id ?? started.id

  if (!conversationId || !messageId) {
    throw new Error('Genie no devolvió los identificadores de la conversación.')
  }

  let message = started
  let status = String(started?.status || 'PENDING').toUpperCase()
  const startedAt = Date.now()

  while (!['COMPLETED', 'FAILED', 'CANCELLED'].includes(status)) {
    if (Date.now() - startedAt > 90_000) {
      throw new Error('Genie excedió el tiempo de espera (90 s).')
    }
    await sleep(1200)
    message = await databricksFetch(
      `${base}/conversations/${encodeURIComponent(conversationId)}/messages/${encodeURIComponent(messageId)}`,
    )
    status = String(message?.status || 'PENDING').toUpperCase()
  }

  if (status !== 'COMPLETED') {
    throw new Error(message?.error?.message || `Genie terminó con estado ${status}.`)
  }

  return {
    conversationId,
    messageId,
    ...extractGenieContent(message),
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

function serveFile(res, filePath) {
  const extension = path.extname(filePath).toLowerCase()
  const headers = {
    'Content-Type': MIME_TYPES[extension] || 'application/octet-stream',
    'Cache-Control': extension === '.html' ? 'no-cache' : 'public, max-age=31536000, immutable',
  }
  fs.createReadStream(filePath)
    .on('error', () => {
      res.writeHead(500)
      res.end('No se pudo leer el archivo.')
    })
    .pipe(res.writeHead(200, headers))
}

function serveStatic(req, res, pathname) {
  if (!fs.existsSync(DIST_DIR)) return false

  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '')
  const filePath = path.resolve(DIST_DIR, relative)

  if (!filePath.startsWith(DIST_DIR)) return false

  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    serveFile(res, filePath)
    return true
  }

  if (!path.extname(filePath)) {
    const indexPath = path.join(DIST_DIR, 'index.html')
    if (fs.existsSync(indexPath)) {
      serveFile(res, indexPath)
      return true
    }
  }

  return false
}

const server = http.createServer(async (req, res) => {
  setCors(res)

  if (req.method === 'OPTIONS') {
    res.writeHead(204)
    res.end()
    return
  }

  const requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  const { pathname } = requestUrl

  try {
    if (req.method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        databricksConfigured,
        genieConfigured,
        warehouseId: WAREHOUSE_ID ? 'configurado' : '',
        timestamp: new Date().toISOString(),
      })
      return
    }

    if (req.method === 'POST' && pathname === '/api/databricks/query') {
      const body = await readBody(req)
      const result = await executeStatement(body.statement)
      sendJson(res, 200, result)
      return
    }

    if (req.method === 'POST' && pathname === '/api/genie') {
      const body = await readBody(req)
      const result = await askGenie(body.question)
      sendJson(res, 200, result)
      return
    }

    if (pathname.startsWith('/api/')) {
      sendJson(res, 404, { error: 'Ruta de API no encontrada.' })
      return
    }

    if (req.method === 'GET' && serveStatic(req, res, pathname)) return

    sendJson(res, 404, { error: 'Recurso no encontrado. Ejecuta "npm run build" para servir la app compilada.' })
  } catch (error) {
    const status = /no está configurado/i.test(error.message) ? 503 : 500
    sendJson(res, status, { error: error.message || 'Error interno del servidor.' })
  }
})

server.listen(PORT, () => {
  console.log(`\n  Admisión Analytics · proxy Databricks`)
  console.log(`  Servidor:  http://localhost:${PORT}`)
  console.log(`  Databricks: ${databricksConfigured ? 'configurado' : 'sin configurar'}${WAREHOUSE_ID ? ` (warehouse ${WAREHOUSE_ID})` : ''}`)
  console.log(`  Genie:      ${genieConfigured ? 'configurado' : 'sin configurar'}`)
  console.log(`  Static:     ${fs.existsSync(DIST_DIR) ? 'dist disponible' : 'sin dist (usa npm run dev)'}\n`)
})
