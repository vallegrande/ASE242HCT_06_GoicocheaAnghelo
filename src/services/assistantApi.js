
const USE_MOCK_DATA = true // NUEVO: activa las respuestas simuladas para las pruebas.

// NUEVO: endpoint previsto para conectar React con Spring Boot.
const API_URL = '/api/assistant/query'

// NUEVO: respuestas de demostración según las palabras de la consulta.
const mockReplies = [
  {
    match: ['venta', 'vendimos', 'ingreso'],
    answer: 'Según los datos de demostración, las ventas registradas suman S/ 124,500. La categoría Electrónica presenta el mayor importe, con S/ 48,500. Recuerda que estos valores son ficticios.',
  },
  {
    match: ['pedido', 'orden'],
    answer: 'El conjunto de demostración contiene 1,280 pedidos. En la tabla de ejemplo puedes consultar pedidos completados, pendientes y cancelados. Para obtener cifras reales necesitamos conectar la API.',
  },
  {
    match: ['categoría', 'categoria', 'producto'],
    answer: 'Electrónica es la categoría con mayores ingresos en los datos simulados, seguida de Accesorios y Hogar. Esta comparación es ilustrativa y no representa ventas reales.',
  },
  {
    match: ['arquitectura', 'spark', 's3', 'distribuida'],
    answer: 'La arquitectura propuesta es React → Spring Boot REST API → Apache Spark → Amazon S3. React presenta los resultados; Spring Boot expone los endpoints; Spark procesa los datos y S3 almacena las capas Bronze, Silver y Gold.',
  },
]

// NUEVO: centraliza la consulta del asistente y permite cambiar de mock a API REST.
export async function askAssistant(question) {
  if (USE_MOCK_DATA) {
    // NUEVO: simula el tiempo de respuesta del servicio.
    await new Promise((resolve) => setTimeout(resolve, 650))

    const normalized = question.toLowerCase()

    // NUEVO: busca una respuesta según las palabras de la pregunta.
    const result = mockReplies.find((item) =>
      item.match.some((keyword) => normalized.includes(keyword)),
    )

    return {
      answer: result?.answer ??
        'Puedo orientarte sobre ventas, pedidos, categorías y la arquitectura distribuida. Esta es una respuesta de demostración; para responder preguntas con datos reales debemos conectar el servicio con Spring Boot y el sistema de analítica.',
      mode: 'mock',
    }
  }

  // NUEVO: envía la pregunta al endpoint real mediante HTTP POST.
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question }),
  })

  if (!response.ok) {
    throw new Error(`No se pudo consultar el asistente (HTTP ${response.status}).`)
  }

  return response.json()
}
